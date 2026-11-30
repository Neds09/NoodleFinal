// Kursų valdiklis (Nedas Liutkus)
// PA: Peržiūrėti kursą, Sukurti kursą, Redaguoti kursą, Patvirtinti kursą
// (taip pat studento registracija į kursą, sukurianti Dalyvio įrašą)
import {
  BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { z } from 'zod';
import { siandien, tikrinti } from '../bendra/pagalba';
import { reikalavimuId } from '../bendra/skaiciavimai';
import { NEARCHYVUOTAS, rastiKursa, tikrintiSavininka } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role, turiTeises } from '../bendra/teises';
import { uztikrintiDestytoja, uztikrintiStudenta } from '../bendra/roles';
import {
  Dalyvis, Kategorija, Kursas, KURSO_BUSENA, REGISTRACIJOS_BUSENA, SudetingumoLygis, Uzsiemimas,
} from '../modeliai';

const kursoSchema = z.object({
  pavadinimas: z.string().trim().min(3, 'pavadinimas per trumpas').max(255),
  aprasymas: z.string().trim().min(10, 'aprašymas per trumpas').max(255),
  // Reikalavimai – kursai, kuriuos studentas turi būti baigęs prieš registruodamasis
  reikalavimai: z.array(z.number().int()).max(20).default([]),
  sudetingumo_lygis: z.number().int().min(1).max(3),
  kategorijos: z.array(z.number().int()).min(1, 'pasirinkite bent vieną kategoriją'),
  uzsiemimai: z.array(z.string().trim().min(1).max(255)).optional(),
});

@Controller()
export class KursuValdiklis {
  constructor(private db: DataSource) {}

  // Kurso duomenys, kurie rodomi sąrašuose ir aprašo lange
  private async kursoKortele(kursas: Kursas) {
    const dalyviuSkaicius = await this.db.getRepository(Dalyvis).countBy({ fk_kursas: kursas.id_kursas });
    return {
      id_kursas: kursas.id_kursas,
      pavadinimas: kursas.pavadinimas,
      aprasymas: kursas.aprasymas,
      reikalavimai: await this.reikalavimuKursai(kursas.reikalavimai),
      sudetingumo_lygis: kursas.sudetingumo_lygis,
      sudetingumas: kursas.sudetingumoLygis?.name,
      busena: kursas.busena,
      busenosPavadinimas: kursas.kursoBusena?.name,
      kategorijos: kursas.kategorijos ?? [],
      destytojas: kursas.destytojas ? `${kursas.destytojas.vardas} ${kursas.destytojas.pavarde}` : '',
      fk_destytojas: kursas.fk_destytojas,
      dalyviuSkaicius,
    };
  }

  // Reikalaujami kursai (DB saugomi tekstu „1,4“) su pavadinimais
  private async reikalavimuKursai(reikalavimai: string | null) {
    const id = reikalavimuId(reikalavimai);
    if (id.length === 0) return [];
    const kursai = await this.db.getRepository(Kursas).findBy({ id_kursas: In(id), busena: NEARCHYVUOTAS });
    return kursai.map((k) => ({ id_kursas: k.id_kursas, pavadinimas: k.pavadinimas }));
  }

  // Patikrina, ar nurodyti reikalaujami kursai egzistuoja ir nėra pats kursas
  private async reikalavimuTekstas(id: number[], pats?: number): Promise<string | null> {
    const unikalus = [...new Set(id)].filter((x) => x !== pats);
    if (unikalus.length === 0) return null;
    const rasta = await this.db.getRepository(Kursas).countBy({ id_kursas: In(unikalus) });
    if (rasta !== unikalus.length) throw new BadRequestException('Nurodytas neegzistuojantis reikalaujamas kursas');
    return unikalus.join(',');
  }

  private readonly rysiai = ['sudetingumoLygis', 'kursoBusena', 'kategorijos', 'destytojas'];

  // Žinynai formoms ir filtrams
  @Get('zinynai')
  async zinynai() {
    return {
      kategorijos: await this.db.getRepository(Kategorija).find({ order: { pavadinimas: 'ASC' } }),
      sudetingumoLygiai: await this.db.getRepository(SudetingumoLygis).find({ order: { id_sudetingumo_lygis: 'ASC' } }),
      // Kursai, kuriuos galima nurodyti kaip reikalavimus
      kursai: (await this.db.getRepository(Kursas).find({ where: { busena: KURSO_BUSENA.PASKELBTAS }, order: { pavadinimas: 'ASC' } }))
        .map((k) => ({ id_kursas: k.id_kursas, pavadinimas: k.pavadinimas })),
    };
  }

  // PA „Peržiūrėti kursą“ – paskelbtų kursų sąrašas su filtrais (Filtravimo langas)
  @Get('kursai')
  async sarasas(
    @Query('paieska') paieska?: string,
    @Query('kategorija') kategorija?: string,
    @Query('sudetingumas') sudetingumas?: string,
  ) {
    const kursai = await this.db.getRepository(Kursas).find({
      where: { busena: KURSO_BUSENA.PASKELBTAS },
      relations: this.rysiai,
      order: { pavadinimas: 'ASC' },
    });

    const atrinkti = kursai.filter((k) => {
      if (paieska && !(k.pavadinimas + ' ' + k.aprasymas).toLowerCase().includes(paieska.toLowerCase())) return false;
      if (kategorija && !k.kategorijos.some((kat) => kat.id_kategorija === Number(kategorija))) return false;
      if (sudetingumas && k.sudetingumo_lygis !== Number(sudetingumas)) return false;
      return true;
    });
    return Promise.all(atrinkti.map((k) => this.kursoKortele(k)));
  }

  // PA „Peržiūrėti kursą“ – vieno kurso aprašas
  @Get('kursai/:id')
  async aprasas(@Naudotojas() as: PrisijungesNaudotojas | undefined, @Param('id', ParseIntPipe) id: number) {
    const kursas = await this.db.getRepository(Kursas).findOne({ where: { id_kursas: id, busena: NEARCHYVUOTAS }, relations: this.rysiai });
    if (!kursas) throw new NotFoundException('Kursas nerastas');

    // Nepaskelbtą kursą mato tik jo dėstytojas ir administratorius
    const savininkas = turiTeises(as, 'Dėstytojas') && as!.id === kursas.fk_destytojas;
    if (kursas.busena !== KURSO_BUSENA.PASKELBTAS && !savininkas && as?.role !== 'Administratorius') {
      throw new ForbiddenException('Kursas dar nepaskelbtas');
    }

    const uzsiemimai = await this.db.getRepository(Uzsiemimas).find({ where: { fk_kursas: id }, order: { eiles_numeris: 'ASC' } });
    const dalyvis = as ? await this.db.getRepository(Dalyvis).findOneBy({ fk_kursas: id, fk_studentas: as.id }) : null;

    return {
      ...(await this.kursoKortele(kursas)),
      uzsiemimai: uzsiemimai.map((u) => ({ id_uzsiemimas: u.id_uzsiemimas, pavadinimas: u.pavadinimas, eiles_numeris: u.eiles_numeris })),
      uzsiregistraves: dalyvis !== null,
      savininkas,
    };
  }

  // Mano kursų sąrašas: kursai, į kuriuos naudotojas užsiregistravo (kaip studentas),
  // ir – dėstytojui bei administratoriui – jo sukurti kursai
  @Get('mano-kursai')
  @Role('Studentas')
  async manoKursai(@Naudotojas() as: PrisijungesNaudotojas) {
    let sukurti: unknown[] = [];
    if (turiTeises(as, 'Dėstytojas')) {
      const kursai = await this.db.getRepository(Kursas).find({ where: { fk_destytojas: as.id, busena: NEARCHYVUOTAS }, relations: this.rysiai, order: { id_kursas: 'ASC' } });
      sukurti = await Promise.all(kursai.map((k) => this.kursoKortele(k)));
    }
    const dalyviai = await this.db.getRepository(Dalyvis).find({ where: { fk_studentas: as.id }, relations: ['registracijosBusena'] });
    const kursai = await this.db.getRepository(Kursas).find({
      where: { id_kursas: In(dalyviai.map((d) => d.fk_kursas)), busena: NEARCHYVUOTAS }, relations: this.rysiai,
    });
    const uzsiregistruota = await Promise.all(
      kursai.map(async (k) => {
        const dalyvis = dalyviai.find((d) => d.fk_kursas === k.id_kursas)!;
        return { ...(await this.kursoKortele(k)), baigtumo_procentas: dalyvis.baigtumo_procentas, registracija: dalyvis.registracijosBusena.name };
      }),
    );
    return { sukurti, uzsiregistruota };
  }

  // PA „Sukurti kursą“ – kursas sukuriamas su būsena „Laukia patvirtinimo“
  @Post('kursai')
  @Role('Dėstytojas')
  async sukurti(@Naudotojas() as: PrisijungesNaudotojas, @Body() body: unknown) {
    const duomenys = tikrinti(kursoSchema, body);
    await uztikrintiDestytoja(this.db, as.id); // administratorius kursą kuria kaip dėstytojas
    const kategorijos = await this.db.getRepository(Kategorija).findBy({ id_kategorija: In(duomenys.kategorijos) });

    const kursas = await this.db.getRepository(Kursas).save({
      pavadinimas: duomenys.pavadinimas,
      aprasymas: duomenys.aprasymas,
      reikalavimai: await this.reikalavimuTekstas(duomenys.reikalavimai),
      sudetingumo_lygis: duomenys.sudetingumo_lygis,
      busena: KURSO_BUSENA.LAUKIA_PATVIRTINIMO,
      fk_destytojas: as.id,
      fk_administratorius: null,
      kategorijos,
    });

    const pavadinimai = duomenys.uzsiemimai?.length ? duomenys.uzsiemimai : ['Įvadas'];
    for (let i = 0; i < pavadinimai.length; i++) {
      await this.db.getRepository(Uzsiemimas).save({ pavadinimas: pavadinimai[i], eiles_numeris: i + 1, fk_kursas: kursas.id_kursas });
    }
    return { id_kursas: kursas.id_kursas, pranesimas: 'Kursas sukurtas ir laukia administratoriaus patvirtinimo' };
  }

  // PA „Redaguoti kursą“
  @Put('kursai/:id')
  @Role('Dėstytojas')
  async redaguoti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    await tikrintiSavininka(this.db, id, as);
    const duomenys = tikrinti(kursoSchema, body);
    const kursas = await this.db.getRepository(Kursas).findOneOrFail({ where: { id_kursas: id }, relations: ['kategorijos'] });

    kursas.pavadinimas = duomenys.pavadinimas;
    kursas.aprasymas = duomenys.aprasymas;
    kursas.reikalavimai = await this.reikalavimuTekstas(duomenys.reikalavimai, id);
    kursas.sudetingumo_lygis = duomenys.sudetingumo_lygis;
    kursas.kategorijos = await this.db.getRepository(Kategorija).findBy({ id_kategorija: In(duomenys.kategorijos) });
    // Grąžintas taisyti kursas po pataisymo vėl laukia patvirtinimo
    if (kursas.busena === KURSO_BUSENA.GRAZINTAS_TAISYTI) kursas.busena = KURSO_BUSENA.LAUKIA_PATVIRTINIMO;
    await this.db.getRepository(Kursas).save(kursas);
    return { pranesimas: 'Kurso duomenys atnaujinti' };
  }

  // PA „Patvirtinti kursą“ – laukiančių kursų sąrašas
  @Get('laukiantys-kursai')
  @Role('Administratorius')
  async laukiantys() {
    const kursai = await this.db.getRepository(Kursas).find({
      where: { busena: KURSO_BUSENA.LAUKIA_PATVIRTINIMO }, relations: this.rysiai, order: { id_kursas: 'ASC' },
    });
    return Promise.all(kursai.map((k) => this.kursoKortele(k)));
  }

  // PA „Patvirtinti kursą“ – patvirtinti arba grąžinti taisyti
  @Post('kursai/:id/patvirtinimas')
  @Role('Administratorius')
  async patvirtinti(
    @Naudotojas() as: PrisijungesNaudotojas,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { patvirtinti?: boolean },
  ) {
    const kursas = await rastiKursa(this.db, id);
    if (kursas.busena !== KURSO_BUSENA.LAUKIA_PATVIRTINIMO) throw new BadRequestException('Kursas nelaukia patvirtinimo');

    if (body.patvirtinti) {
      kursas.busena = KURSO_BUSENA.PASKELBTAS;
      kursas.fk_administratorius = as.id;
    } else {
      kursas.busena = KURSO_BUSENA.GRAZINTAS_TAISYTI;
    }
    await this.db.getRepository(Kursas).save(kursas);
    return {
      pranesimas: body.patvirtinti ? `Kursas „${kursas.pavadinimas}“ patvirtintas ir paskelbtas` : `Kursas „${kursas.pavadinimas}“ grąžintas taisyti`,
    };
  }

  // Studento registracija į kursą (sukuriamas Dalyvio įrašas)
  @Post('kursai/:id/registracija')
  @Role('Studentas')
  async registruotis(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const kursas = await rastiKursa(this.db, id);
    if (kursas.busena !== KURSO_BUSENA.PASKELBTAS) throw new BadRequestException('Kursas dar nepaskelbtas');
    if (await this.db.getRepository(Dalyvis).existsBy({ fk_kursas: id, fk_studentas: as.id })) {
      throw new BadRequestException('Jūs jau užsiregistravote į šį kursą');
    }
    if (kursas.fk_destytojas === as.id) throw new BadRequestException('Į savo kursą registruotis negalima');

    // Kurso reikalavimai: turi būti baigti visi reikalaujami kursai
    const nebaigti = [];
    for (const reikalaujamas of await this.reikalavimuKursai(kursas.reikalavimai)) {
      const d = await this.db.getRepository(Dalyvis).findOneBy({ fk_kursas: reikalaujamas.id_kursas, fk_studentas: as.id });
      if (!d || (d.busena !== REGISTRACIJOS_BUSENA.BAIGTA && d.baigtumo_procentas < 100)) nebaigti.push(reikalaujamas.pavadinimas);
    }
    if (nebaigti.length) throw new BadRequestException(`Pirmiausia reikia baigti kursus: ${nebaigti.join(', ')}`);
    await uztikrintiStudenta(this.db, as.id); // dėstytojas ar administratorius registruojasi kaip studentas
    await this.db.getRepository(Dalyvis).save({
      fk_kursas: id,
      fk_studentas: as.id,
      registracijos_data: siandien(),
      baigtumo_procentas: 0,
      rizikos_lygis: 0,
      paskutinis_aktyvumas: new Date(),
      busena: REGISTRACIJOS_BUSENA.AKTYVI,
    });
    return { pranesimas: 'Užsiregistravote į kursą' };
  }
}
