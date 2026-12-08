// Testų valdiklis (Titas Balčaitis)
// PA: Sukurti testą, Redaguoti testą, Šalinti testą, Spręsti testą, Peržiūrėti testo įvertinimą
import {
  BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, NotFoundException, Param,
  ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { z } from 'zod';
import { siandien, suapvalinti, tikrinti } from '../bendra/pagalba';
import { ivertintiUzdaraji, testoXp } from '../bendra/skaiciavimai';
import { kursoIdPagalUzsiemima, rastiTesta, tikrintiDalyvi, tikrintiSavininka } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role, turiTeises } from '../bendra/teises';
import {
  Atsakymas, AtsakymoVariantas, BANDYMO_BUSENA, Klausimas, KLAUSIMO_TIPAS, Kursas, Testas, TestoBandymas,
} from '../modeliai';
import { DiVertinimoValdiklis } from './di-vertinimo.valdiklis';
import { PazangosValdiklis } from './pazangos.valdiklis';

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data turi būti formatu YYYY-MM-DD');

const klausimoSchema = z.object({
  tekstas: z.string().trim().min(3, 'klausimo tekstas per trumpas').max(255),
  tipas: z.number().int().min(1).max(2),
  maksimalus_ivertinimas: z.number().int().min(1, 'balas turi būti teigiamas'),
  teisingas_atsakymas: z.string().trim().max(255).optional(),
  variantai: z.array(z.object({ tekstas: z.string().trim().min(1).max(255), teisingas: z.boolean() })).default([]),
});

const testoSchema = z.object({
  pavadinimas: z.string().trim().min(3, 'pavadinimas per trumpas').max(255),
  aprasymas: z.string().trim().max(255).optional(),
  atidarymo_data: data,
  uzdarymo_data: data,
  laiko_limitas: z.number().int().min(1, 'laiko limitas turi būti bent 1 min.'),
  bandymu_kiekis: z.number().int().min(1, 'turi būti leidžiamas bent 1 bandymas'),
  klausimai: z.array(klausimoSchema).min(1, 'testas turi turėti bent vieną klausimą'),
});
type TestoDuomenys = z.infer<typeof testoSchema>;

const atsakymuSchema = z.object({
  atsakymai: z.array(
    z.object({ fk_klausimas: z.number().int(), variantai: z.array(z.number().int()).default([]), tekstas: z.string().max(255).default('') }),
  ),
});

@Controller()
export class TestuValdiklis {
  constructor(private db: DataSource, private diVertinimas: DiVertinimoValdiklis, private pazanga: PazangosValdiklis) {}

  // Papildomi patikrinimai, kurių neaprašo Zod schema
  private tikrintiTesta(duomenys: TestoDuomenys) {
    if (duomenys.uzdarymo_data < duomenys.atidarymo_data) throw new BadRequestException('Uždarymo data negali būti ankstesnė už atidarymo');
    duomenys.klausimai.forEach((k, i) => {
      if (k.tipas === KLAUSIMO_TIPAS.UZDARAS) {
        if (k.variantai.length < 2) throw new BadRequestException(`${i + 1} klausimas: reikia bent 2 atsakymo variantų`);
        if (!k.variantai.some((v) => v.teisingas)) throw new BadRequestException(`${i + 1} klausimas: pažymėkite teisingą variantą`);
      }
    });
  }

  private klausimuIrasai(duomenys: TestoDuomenys) {
    return duomenys.klausimai.map((k) => ({
      tekstas: k.tekstas,
      tipas: k.tipas,
      maksimalus_ivertinimas: k.maksimalus_ivertinimas,
      teisingas_atsakymas: k.tipas === KLAUSIMO_TIPAS.ATVIRAS ? k.teisingas_atsakymas || null : null,
      variantai: k.tipas === KLAUSIMO_TIPAS.UZDARAS ? k.variantai : [],
    }));
  }

  // PA „Sukurti testą“
  @Post('uzsiemimai/:id/testai')
  @Role('Dėstytojas')
  async sukurti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const fk_kursas = await kursoIdPagalUzsiemima(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    const duomenys = tikrinti(testoSchema, body);
    this.tikrintiTesta(duomenys);

    const testas = await this.db.getRepository(Testas).save({
      pavadinimas: duomenys.pavadinimas,
      aprasymas: duomenys.aprasymas || null,
      atidarymo_data: duomenys.atidarymo_data,
      uzdarymo_data: duomenys.uzdarymo_data,
      laiko_limitas: duomenys.laiko_limitas,
      bandymu_kiekis: duomenys.bandymu_kiekis,
      fk_uzsiemimas: id,
      klausimai: this.klausimuIrasai(duomenys) as Klausimas[],
    });
    await this.pazanga.perskaiciuotiKursui(fk_kursas);
    return { id_testas: testas.id_testas, pranesimas: 'Testas sėkmingai sukurtas' };
  }

  // PA „Redaguoti testą“, 2 žingsnis: patikrinama, ar dėstytojas savininkas ir ar testas dar nespręstas;
  // jei redaguoti galima – grąžinami testo duomenys redagavimo langui (su teisingais atsakymais)
  @Get('testai/:id')
  @Role('Dėstytojas')
  async gautiRedagavimui(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { fk_kursas } = await rastiTesta(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    if (await this.db.getRepository(TestoBandymas).existsBy({ fk_testas: id })) {
      throw new ConflictException('Testo redaguoti negalima – jį jau sprendė studentai');
    }
    const testas = await this.db.getRepository(Testas).findOneOrFail({
      where: { id_testas: id }, relations: ['klausimai', 'klausimai.variantai'],
      order: { klausimai: { id_klausimas: 'ASC', variantai: { id_atsakymo_variantas: 'ASC' } } },
    });
    return { ...testas, fk_kursas };
  }

  // PA „Redaguoti testą“ – leidžiama tik kol testo nesprendė nė vienas studentas
  @Put('testai/:id')
  @Role('Dėstytojas')
  async redaguoti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const { testas, fk_kursas } = await rastiTesta(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    if (await this.db.getRepository(TestoBandymas).existsBy({ fk_testas: id })) {
      throw new ConflictException('Testo redaguoti negalima – jį jau sprendė studentai');
    }
    const duomenys = tikrinti(testoSchema, body);
    this.tikrintiTesta(duomenys);

    await this.db.transaction(async (tx) => {
      await tx.getRepository(Klausimas).delete({ fk_testas: id });
      Object.assign(testas, {
        pavadinimas: duomenys.pavadinimas, aprasymas: duomenys.aprasymas || null,
        atidarymo_data: duomenys.atidarymo_data, uzdarymo_data: duomenys.uzdarymo_data,
        laiko_limitas: duomenys.laiko_limitas, bandymu_kiekis: duomenys.bandymu_kiekis,
      });
      testas.klausimai = this.klausimuIrasai(duomenys) as Klausimas[];
      await tx.getRepository(Testas).save(testas);
    });
    return { pranesimas: 'Testas sėkmingai atnaujintas' };
  }

  // PA „Šalinti testą“ – testas pašalinamas kartu su klausimais ir visais studentų bandymais bei atsakymais
  // (išoriniai raktai ON DELETE CASCADE), todėl jis nebeskaičiuojamas pažangoje ir statistikoje
  @Delete('testai/:id')
  @Role('Dėstytojas')
  async salinti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { fk_kursas } = await rastiTesta(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    await this.db.getRepository(Testas).delete({ id_testas: id });
    await this.pazanga.perskaiciuotiKursui(fk_kursas);
    return { pranesimas: 'Testas sėkmingai pašalintas' };
  }

  // PA „Spręsti testą“ – 1 žingsnis: patikrinama registracija ir likę bandymai, sukuriamas testo bandymas,
  // grąžinami klausimai (be teisingų atsakymų) ir laikmatis
  @Post('testai/:id/bandymai')
  @Role('Studentas')
  async pradeti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { testas, fk_kursas } = await rastiTesta(this.db, id);
    await tikrintiDalyvi(this.db, fk_kursas, as);

    const diena = siandien();
    if (diena < testas.atidarymo_data) throw new BadRequestException(`Testas bus atidarytas ${testas.atidarymo_data}`);
    if (diena > testas.uzdarymo_data) throw new BadRequestException('Testo laikas baigėsi');

    const bandymai = await this.db.getRepository(TestoBandymas).findBy({ fk_testas: id, fk_studentas: as.id });
    let bandymas = bandymai.find((b) => b.busena === BANDYMO_BUSENA.VYKSTA) ?? null;

    // Nebaigtas bandymas, kurio laikas jau baigėsi, nutraukiamas
    if (bandymas && this.likoSekundziu(bandymas, testas) <= 0) {
      await this.nutrauktiBandyma(bandymas);
      bandymas = null;
    }
    if (!bandymas) {
      if (bandymai.length >= testas.bandymu_kiekis) throw new BadRequestException('Išnaudoti visi leidžiami bandymai');
      bandymas = await this.db.getRepository(TestoBandymas).save({
        pradzios_laikas: new Date(), busena: BANDYMO_BUSENA.VYKSTA, fk_studentas: as.id, fk_testas: id,
      });
    }

    const klausimai = await this.db.getRepository(Klausimas).find({
      where: { fk_testas: id }, relations: ['variantai'], order: { id_klausimas: 'ASC', variantai: { id_atsakymo_variantas: 'ASC' } },
    });
    return {
      id_testo_bandymas: bandymas.id_testo_bandymas,
      testas: { id_testas: testas.id_testas, pavadinimas: testas.pavadinimas, aprasymas: testas.aprasymas, fk_kursas },
      likoSekundziu: this.likoSekundziu(bandymas, testas),
      bandymoNr: bandymai.length + (bandymai.some((b) => b.id_testo_bandymas === bandymas!.id_testo_bandymas) ? 0 : 1),
      klausimai: klausimai.map((k) => ({
        id_klausimas: k.id_klausimas,
        tekstas: k.tekstas,
        tipas: k.tipas,
        maksimalus_ivertinimas: k.maksimalus_ivertinimas,
        keliTeisingi: k.variantai.filter((v) => v.teisingas).length > 1,
        variantai: k.variantai.map((v) => ({ id_atsakymo_variantas: v.id_atsakymo_variantas, tekstas: v.tekstas })),
      })),
    };
  }

  private likoSekundziu(bandymas: TestoBandymas, testas: Testas): number {
    const pabaiga = new Date(bandymas.pradzios_laikas).getTime() + testas.laiko_limitas * 60 * 1000;
    return Math.max(0, Math.round((pabaiga - Date.now()) / 1000));
  }

  private async nutrauktiBandyma(bandymas: TestoBandymas) {
    bandymas.busena = BANDYMO_BUSENA.LAIKAS_BAIGESI;
    bandymas.pabaigos_laikas = new Date();
    bandymas.bendras_ivertinimas = 0;
    await this.db.getRepository(TestoBandymas).save(bandymas);
  }

  // Geriausias studento rezultatas teste (XP skaičiuojamas tik už pagerėjimą)
  private async geriausias(fk_testas: number, fk_studentas: number): Promise<number | null> {
    const bandymai = await this.db.getRepository(TestoBandymas).findBy({ fk_testas, fk_studentas, busena: In([BANDYMO_BUSENA.BAIGTAS, BANDYMO_BUSENA.LAIKAS_BAIGESI]) });
    const balai = bandymai.map((b) => b.bendras_ivertinimas).filter((b): b is number => b !== null);
    return balai.length ? Math.max(...balai) : null;
  }

  private async maksimalusBalas(fk_testas: number): Promise<number> {
    const klausimai = await this.db.getRepository(Klausimas).findBy({ fk_testas });
    return klausimai.reduce((s, k) => s + k.maksimalus_ivertinimas, 0);
  }

  // PA „Spręsti testą“ – 2 žingsnis: atsakymų pateikimas ir įvertinimas
  @Post('bandymai/:id/pateikimas')
  @Role('Studentas')
  async pateikti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const bandymas = await this.db.getRepository(TestoBandymas).findOne({ where: { id_testo_bandymas: id }, relations: ['testas'] });
    if (!bandymas || bandymas.fk_studentas !== as.id) throw new NotFoundException('Bandymas nerastas');
    if (bandymas.busena !== BANDYMO_BUSENA.VYKSTA) throw new BadRequestException('Šis bandymas jau baigtas');
    const { atsakymai } = tikrinti(atsakymuSchema, body);
    const { fk_kursas } = await rastiTesta(this.db, bandymas.fk_testas);

    // [laikas pasibaigęs] – atsakymai nevertinami, bandymas nutraukiamas ir studentui pranešama, kad laikas baigėsi
    const praejoMs = Date.now() - new Date(bandymas.pradzios_laikas).getTime();
    if (praejoMs > bandymas.testas.laiko_limitas * 60000) {
      await this.nutrauktiBandyma(bandymas);
      await this.pazanga.atnaujintiPazanga(as.id, fk_kursas);
      throw new BadRequestException('Laikas baigėsi – bandymas nutrauktas');
    }

    const ankstesnisGeriausias = await this.geriausias(bandymas.fk_testas, as.id);
    const klausimai = await this.db.getRepository(Klausimas).find({ where: { fk_testas: bandymas.fk_testas }, relations: ['variantai'] });
    let suma = 0;
    let laukiaDestytojo = 0;

    for (const klausimas of klausimai) {
      const atsakymas = atsakymai.find((a) => a.fk_klausimas === klausimas.id_klausimas) ?? { variantai: [], tekstas: '' };
      const irasas = new Atsakymas();
      irasas.fk_testo_bandymas = id;
      irasas.fk_klausimas = klausimas.id_klausimas;

      if (klausimas.tipas === KLAUSIMO_TIPAS.UZDARAS) {
        // Uždarasis klausimas lyginamas su teisingais variantais
        const teisingi = klausimas.variantai.filter((v) => v.teisingas).map((v) => v.id_atsakymo_variantas);
        irasas.ivertinimas = ivertintiUzdaraji(teisingi, atsakymas.variantai, klausimas.maksimalus_ivertinimas);
        irasas.pasirinktiVariantai = await this.db.getRepository(AtsakymoVariantas).findBy({
          id_atsakymo_variantas: In(atsakymas.variantai), fk_klausimas: klausimas.id_klausimas,
        });
      } else {
        // Atvirasis klausimas vertinamas per DI vertinimo valdiklį; jei DI nepasiekiamas –
        // klausimas pažymimas rankiniam dėstytojo vertinimui (įvertinimas lieka tuščias)
        const vertinimas = await this.diVertinimas.vertintiTestoAtsakyma(klausimas, atsakymas.tekstas);
        irasas.irasytas_atsakymas = atsakymas.tekstas || null;
        irasas.ivertinimas = vertinimas ? vertinimas.balas : null;
        irasas.di_komentaras = vertinimas ? vertinimas.komentaras.slice(0, 255) : null;
        if (!vertinimas) laukiaDestytojo++;
      }
      suma += irasas.ivertinimas ?? 0;
      await this.db.getRepository(Atsakymas).save(irasas);
    }

    const maksimalus = klausimai.reduce((s, k) => s + k.maksimalus_ivertinimas, 0);
    bandymas.bendras_ivertinimas = suapvalinti(suma);
    bandymas.pabaigos_laikas = new Date();
    bandymas.busena = BANDYMO_BUSENA.BAIGTAS;
    await this.db.getRepository(TestoBandymas).save(bandymas);

    // Pažangos atnaujinimas per Pažangos valdiklį (XP tik už geresnį nei ankstesnis rezultatą)
    const xp = Math.max(0, testoXp(bandymas.bendras_ivertinimas, maksimalus) - testoXp(ankstesnisGeriausias, maksimalus));
    await this.pazanga.atnaujintiPazanga(as.id, fk_kursas, xp);

    return { id_testo_bandymas: id, bendras_ivertinimas: bandymas.bendras_ivertinimas, maksimalus, laukiaDestytojo };
  }

  // Vieno bandymo atsakymai su įvertinimais (rezultatų langui)
  private async bandymoDetales(bandymas: TestoBandymas) {
    const klausimai = await this.db.getRepository(Klausimas).find({
      where: { fk_testas: bandymas.fk_testas }, relations: ['variantai'], order: { id_klausimas: 'ASC', variantai: { id_atsakymo_variantas: 'ASC' } },
    });
    const atsakymai = await this.db.getRepository(Atsakymas).find({ where: { fk_testo_bandymas: bandymas.id_testo_bandymas }, relations: ['pasirinktiVariantai'] });
    return klausimai.map((k) => {
      const atsakymas = atsakymai.find((a) => a.fk_klausimas === k.id_klausimas);
      const pasirinktiId = atsakymas?.pasirinktiVariantai.map((v) => v.id_atsakymo_variantas) ?? [];
      return {
        id_klausimas: k.id_klausimas,
        id_atsakymas: atsakymas?.id_atsakymas ?? null,
        tekstas: k.tekstas,
        tipas: k.tipas,
        maksimalus_ivertinimas: k.maksimalus_ivertinimas,
        ivertinimas: atsakymas ? atsakymas.ivertinimas : 0,
        laukiaVertinimo: !!atsakymas && atsakymas.ivertinimas === null,
        irasytas_atsakymas: atsakymas?.irasytas_atsakymas ?? null,
        di_komentaras: atsakymas?.di_komentaras ?? null,
        teisingas_atsakymas: k.teisingas_atsakymas,
        variantai: k.variantai.map((v) => ({ tekstas: v.tekstas, teisingas: v.teisingas, pasirinktas: pasirinktiId.includes(v.id_atsakymo_variantas) })),
      };
    });
  }

  // PA „Peržiūrėti testo įvertinimą“.
  // Studentas mato savo bandymus; kurso dėstytojas – visų kurso studentų bandymus (?bandymas= pasirenka vieną).
  @Get('testai/:id/rezultatai')
  @Role('Studentas')
  async rezultatai(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Query('bandymas') bandymoId?: string) {
    const { testas, fk_kursas } = await rastiTesta(this.db, id);
    const kursas = await this.db.getRepository(Kursas).findOneByOrFail({ id_kursas: fk_kursas });
    const destytojoVaizdas = turiTeises(as, 'Dėstytojas') && kursas.fk_destytojas === as.id;
    if (!destytojoVaizdas) await tikrintiDalyvi(this.db, fk_kursas, as);

    const salygos: any = { fk_testas: id, busena: In([BANDYMO_BUSENA.BAIGTAS, BANDYMO_BUSENA.LAIKAS_BAIGESI]) };
    if (!destytojoVaizdas) salygos.fk_studentas = as.id;
    const bandymai = await this.db.getRepository(TestoBandymas).find({
      where: salygos, relations: ['bandymoBusena', 'studentas', 'atsakymai'], order: { pradzios_laikas: 'ASC' },
    });
    // [bandymas nebaigtas arba nėra teisių]
    if (bandymai.length === 0) throw new BadRequestException(destytojoVaizdas ? 'Šio testo dar niekas nesprendė' : 'Šio testo dar nesprendėte');

    const pasirinktas = bandymai.find((b) => b.id_testo_bandymas === Number(bandymoId)) ?? bandymai[bandymai.length - 1];
    const nr: Record<number, number> = {};
    return {
      testas: { id_testas: testas.id_testas, pavadinimas: testas.pavadinimas, bandymu_kiekis: testas.bandymu_kiekis, fk_kursas },
      destytojoVaizdas,
      maksimalus: await this.maksimalusBalas(id),
      bandymai: bandymai.map((b) => {
        nr[b.fk_studentas] = (nr[b.fk_studentas] ?? 0) + 1;
        return {
          id_testo_bandymas: b.id_testo_bandymas, nr: nr[b.fk_studentas], bendras_ivertinimas: b.bendras_ivertinimas,
          busena: b.bandymoBusena.name, pabaigos_laikas: b.pabaigos_laikas,
          studentas: `${b.studentas.vardas} ${b.studentas.pavarde}`,
          laukiaVertinimo: b.atsakymai.some((a) => a.ivertinimas === null),
        };
      }),
      pasirinktasId: pasirinktas.id_testo_bandymas,
      klausimai: await this.bandymoDetales(pasirinktas),
    };
  }

  // Rankinis atvirojo atsakymo įvertinimas, kai DI buvo nepasiekiamas (arba dėstytojas keičia DI balą)
  @Post('atsakymai/:id/ivertinimas')
  @Role('Dėstytojas')
  async ivertintiAtsakyma(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: { ivertinimas?: number; komentaras?: string }) {
    const atsakymas = await this.db.getRepository(Atsakymas).findOne({ where: { id_atsakymas: id }, relations: ['klausimas', 'testoBandymas'] });
    if (!atsakymas) throw new NotFoundException('Atsakymas nerastas');
    const { fk_kursas } = await rastiTesta(this.db, atsakymas.klausimas.fk_testas);
    await tikrintiSavininka(this.db, fk_kursas, as);

    const balas = Number(body.ivertinimas);
    if (!Number.isFinite(balas) || balas < 0 || balas > atsakymas.klausimas.maksimalus_ivertinimas) {
      throw new BadRequestException(`Balas turi būti nuo 0 iki ${atsakymas.klausimas.maksimalus_ivertinimas}`);
    }
    const bandymas = atsakymas.testoBandymas;
    const maksimalus = await this.maksimalusBalas(bandymas.fk_testas);
    const ankstesnisGeriausias = await this.geriausias(bandymas.fk_testas, bandymas.fk_studentas);

    atsakymas.ivertinimas = balas;
    atsakymas.di_komentaras = (body.komentaras?.trim() || 'Įvertino dėstytojas').slice(0, 255);
    await this.db.getRepository(Atsakymas).save(atsakymas);

    // Perskaičiuojamas bendras bandymo balas
    const visi = await this.db.getRepository(Atsakymas).findBy({ fk_testo_bandymas: bandymas.id_testo_bandymas });
    bandymas.bendras_ivertinimas = suapvalinti(visi.reduce((s, a) => s + (a.ivertinimas ?? 0), 0));
    await this.db.getRepository(TestoBandymas).save(bandymas);

    const naujasGeriausias = await this.geriausias(bandymas.fk_testas, bandymas.fk_studentas);
    const xp = Math.max(0, testoXp(naujasGeriausias, maksimalus) - testoXp(ankstesnisGeriausias, maksimalus));
    await this.pazanga.pridetiTasku(bandymas.fk_studentas, xp);
    return { pranesimas: 'Atsakymas įvertintas', bendras_ivertinimas: bandymas.bendras_ivertinimas };
  }
}
