// Pažangos valdiklis (Aistis Šimoliūnas)
// PA: Peržiūrėti pažangą, Peržiūrėti lyderių lentelę.
// Kiti valdikliai (Testų, Užduočių, Sertifikatų, Apdovanojimų, Rizikos vertinimo, Statistikos)
// kreipiasi į šį valdiklį, kai reikia perskaičiuoti ar gauti studento pažangą.
//
// Pažangos taisyklės:
//  - Užsiėmimas (pamoka) baigtas, kai atlikti visi jo testai ir pateiktos visos užduotys.
//    Baigtumo procentas = baigti užsiėmimai / užsiėmimai, kuriuose yra testų ar užduočių.
//  - XP: testas – iki 10 (pagal geriausią rezultatą), užduotis – 5, baigtas užsiėmimas – 20,
//    pirmas mokymosi veiksmas per dieną – 5, apdovanojimai – pagal apdovanojimo taisyklę.
import { BadRequestException, Controller, Get, Injectable, Query } from '@nestjs/common';
import { DataSource, In, Not } from 'typeorm';
import { NEARCHYVUOTAS } from '../bendra/prieiga';
import { suapvalinti, testoXp, XP } from '../bendra/skaiciavimai';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import {
  BANDYMO_BUSENA, Dalyvis, GautasApdovanojimas, Klausimas, Kursas, Sprendimas, Studentas, Testas,
  REGISTRACIJOS_BUSENA, TestoBandymas, Uzduotis, Uzsiemimas,
} from '../modeliai';

export interface KursoRezultatai {
  uzsiemimai: { id_uzsiemimas: number; pavadinimas: string; baigtas: boolean; turiDarbu: boolean }[];
  testai: { id_testas: number; pavadinimas: string; balas: number | null; maksimalus: number; uzdarymo_data: string; laukiaVertinimo: boolean }[];
  uzduotys: { id_uzduotis: number; pavadinimas: string; busena: string | null; ivertinimas: number | null; maksimalus: number; uzdarymo_data: string }[];
  baigtaUzsiemimu: number;
  uzsiemimuSuDarbais: number;
  baigtumoProcentas: number;
  vidurkisProc: number | null; // visų įvertintų darbų vidurkis procentais
  praleistaMinuciu: number; // testų sprendimo laikas
  kursoXp: number; // XP, surinkti šiame kurse
}

@Injectable()
@Controller()
export class PazangosValdiklis {
  constructor(private db: DataSource) {}

  // Surenka vieno studento rezultatus viename kurse
  async kursoRezultatai(fk_studentas: number, fk_kursas: number): Promise<KursoRezultatai> {
    const uzsiemimai = await this.db.getRepository(Uzsiemimas).find({ where: { fk_kursas }, order: { eiles_numeris: 'ASC' } });
    const r: KursoRezultatai = {
      uzsiemimai: [], testai: [], uzduotys: [], baigtaUzsiemimu: 0, uzsiemimuSuDarbais: 0,
      baigtumoProcentas: 0, vidurkisProc: null, praleistaMinuciu: 0, kursoXp: 0,
    };
    const procentai: number[] = [];
    let minutes = 0;

    for (const u of uzsiemimai) {
      let atliktaVisko = true;
      const testai = await this.db.getRepository(Testas).find({ where: { fk_uzsiemimas: u.id_uzsiemimas }, order: { id_testas: 'ASC' } });
      const uzduotys = await this.db.getRepository(Uzduotis).find({ where: { fk_uzsiemimas: u.id_uzsiemimas }, order: { id_uzduotis: 'ASC' } });

      for (const testas of testai) {
        const klausimai = await this.db.getRepository(Klausimas).findBy({ fk_testas: testas.id_testas });
        const maksimalus = klausimai.reduce((s, k) => s + k.maksimalus_ivertinimas, 0);
        const bandymai = await this.db.getRepository(TestoBandymas).find({
          where: { fk_testas: testas.id_testas, fk_studentas, busena: In([BANDYMO_BUSENA.BAIGTAS, BANDYMO_BUSENA.LAIKAS_BAIGESI]) },
          relations: ['atsakymai'],
        });
        let geriausias: number | null = null;
        let laukiaVertinimo = false;
        for (const b of bandymai) {
          if (b.pabaigos_laikas) minutes += (new Date(b.pabaigos_laikas).getTime() - new Date(b.pradzios_laikas).getTime()) / 60000;
          if (b.atsakymai.some((a) => a.ivertinimas === null)) laukiaVertinimo = true;
          if (b.bendras_ivertinimas !== null && (geriausias === null || b.bendras_ivertinimas > geriausias)) geriausias = b.bendras_ivertinimas;
        }
        if (geriausias === null) atliktaVisko = false;
        else {
          if (maksimalus > 0) procentai.push((geriausias / maksimalus) * 100);
          r.kursoXp += testoXp(geriausias, maksimalus);
        }
        r.testai.push({ id_testas: testas.id_testas, pavadinimas: testas.pavadinimas, balas: geriausias, maksimalus, uzdarymo_data: testas.uzdarymo_data, laukiaVertinimo });
      }

      for (const uzduotis of uzduotys) {
        const s = await this.db.getRepository(Sprendimas).findOne({ where: { fk_uzduotis: uzduotis.id_uzduotis, fk_studentas }, relations: ['sprendimoBusena'] });
        if (!s) atliktaVisko = false;
        else r.kursoXp += XP.UZ_UZDUOTI;
        if (s && s.ivertinimas !== null) procentai.push((s.ivertinimas / uzduotis.maksimalus_ivertinimas) * 100);
        r.uzduotys.push({
          id_uzduotis: uzduotis.id_uzduotis, pavadinimas: uzduotis.pavadinimas, busena: s ? s.sprendimoBusena.name : null,
          ivertinimas: s ? s.ivertinimas : null, maksimalus: uzduotis.maksimalus_ivertinimas, uzdarymo_data: uzduotis.uzdarymo_data,
        });
      }

      const turiDarbu = testai.length + uzduotys.length > 0;
      const baigtas = turiDarbu && atliktaVisko;
      if (turiDarbu) r.uzsiemimuSuDarbais++;
      if (baigtas) { r.baigtaUzsiemimu++; r.kursoXp += XP.UZ_UZSIEMIMA; }
      r.uzsiemimai.push({ id_uzsiemimas: u.id_uzsiemimas, pavadinimas: u.pavadinimas, baigtas, turiDarbu });
    }

    // Apdovanojimų XP, gauti šiame kurse
    const gauti = await this.db.getRepository(GautasApdovanojimas).find({ where: { fk_studentas }, relations: ['apdovanojimas'] });
    r.kursoXp += gauti.filter((g) => g.apdovanojimas.fk_kursas === fk_kursas).reduce((s, g) => s + g.apdovanojimas.suteikiami_taskai, 0);

    r.baigtumoProcentas = r.uzsiemimuSuDarbais === 0 ? 0 : suapvalinti((r.baigtaUzsiemimu / r.uzsiemimuSuDarbais) * 100);
    if (procentai.length > 0) r.vidurkisProc = suapvalinti(procentai.reduce((a, b) => a + b, 0) / procentai.length);
    r.praleistaMinuciu = Math.round(minutes);
    return r;
  }

  // Kviečiama po kiekvieno studento mokymosi veiksmo (testo, užduoties):
  // perskaičiuoja baigtumą, skiria XP už naujai baigtus užsiėmimus ir už pirmą veiksmą per dieną
  async atnaujintiPazanga(fk_studentas: number, fk_kursas: number, papildomiXp = 0): Promise<void> {
    const dalyvis = await this.db.getRepository(Dalyvis).findOneBy({ fk_studentas, fk_kursas });
    if (!dalyvis) return;
    // Rezultatai jau apima naują veiksmą; kiek užsiėmimų buvo baigta prieš jį, matyti iš ankstesnio baigtumo
    const dabar = await this.kursoRezultatai(fk_studentas, fk_kursas);
    const buvoBaigta = Math.round((dalyvis.baigtumo_procentas / 100) * dabar.uzsiemimuSuDarbais);
    const naujaiBaigta = Math.max(0, dabar.baigtaUzsiemimu - buvoBaigta);

    let xp = papildomiXp + naujaiBaigta * XP.UZ_UZSIEMIMA;
    if (await this.pirmasVeiksmasSiandien(fk_studentas)) xp += XP.UZ_DIENA;
    await this.pridetiTasku(fk_studentas, xp);

    dalyvis.baigtumo_procentas = dabar.baigtumoProcentas;
    dalyvis.paskutinis_aktyvumas = new Date();
    await this.db.getRepository(Dalyvis).save(dalyvis);
  }

  // Tik perskaičiuoja baigtumo procentą (be XP ir aktyvumo)
  async perskaiciuotiBaigtuma(fk_studentas: number, fk_kursas: number): Promise<void> {
    const r = await this.kursoRezultatai(fk_studentas, fk_kursas);
    await this.db.getRepository(Dalyvis).update({ fk_studentas, fk_kursas }, { baigtumo_procentas: r.baigtumoProcentas });
  }

  // Dėstytojui pridėjus ar pašalinus testą / užduotį, visų kurso dalyvių baigtumas perskaičiuojamas
  async perskaiciuotiKursui(fk_kursas: number): Promise<void> {
    const dalyviai = await this.db.getRepository(Dalyvis).findBy({ fk_kursas });
    for (const d of dalyviai) await this.perskaiciuotiBaigtuma(d.fk_studentas, fk_kursas);
  }

  // Ar šiandien tai pirmas studento mokymosi veiksmas (baigtas testas ar pateikta užduotis)
  private async pirmasVeiksmasSiandien(fk_studentas: number): Promise<boolean> {
    const dienosPradzia = new Date();
    dienosPradzia.setHours(0, 0, 0, 0);
    const [{ kiekis }] = await this.db.query(
      `SELECT (SELECT COUNT(*) FROM testo_bandymas WHERE fk_studentas = $1 AND pabaigos_laikas >= $2)
            + (SELECT COUNT(*) FROM sprendimas WHERE fk_studentas = $1 AND pateikimo_data >= $2) AS kiekis`,
      [fk_studentas, dienosPradzia],
    );
    return Number(kiekis) <= 1;
  }

  async pridetiTasku(fk_studentas: number, taskai: number): Promise<void> {
    if (taskai > 0) await this.db.getRepository(Studentas).increment({ id_naudotojas: fk_studentas }, 'pazangos_taskai', taskai);
  }

  // PA „Peržiūrėti pažangą“
  @Get('pazanga')
  @Role('Studentas')
  async perziuretiPazanga(@Naudotojas() as: PrisijungesNaudotojas) {
    const studentas = await this.db.getRepository(Studentas).findOneBy({ id_naudotojas: as.id });
    const dalyviai = await this.db.getRepository(Dalyvis).find({
      where: { fk_studentas: as.id, kursas: { busena: NEARCHYVUOTAS } }, relations: ['kursas', 'registracijosBusena'], order: { registracijos_data: 'ASC' },
    });

    const kursai = [];
    for (const dalyvis of dalyviai) {
      kursai.push({
        id_kursas: dalyvis.fk_kursas,
        pavadinimas: dalyvis.kursas.pavadinimas,
        busena: dalyvis.registracijosBusena.name,
        ...(await this.kursoRezultatai(as.id, dalyvis.fk_kursas)),
      });
    }
    const apdovanojimai = await this.db.getRepository(GautasApdovanojimas).find({ where: { fk_studentas: as.id }, relations: ['apdovanojimas'] });
    return { pazangos_taskai: studentas?.pazangos_taskai ?? 0, kursai, apdovanojimai };
  }

  // PA „Peržiūrėti lyderių lentelę“
  //  - kurso lentelė: kurso studentai pagal šiame kurse surinktus XP (reikia būti užsiregistravus);
  //  - platformos lentelė: visi studentai pagal bendrus XP.
  @Get('lyderiai')
  @Role('Studentas')
  async lyderiuLentele(@Naudotojas() as: PrisijungesNaudotojas, @Query('kursas') kursoId?: string) {
    const manoKursai = await this.db.getRepository(Dalyvis).find({ where: { fk_studentas: as.id, kursas: { busena: NEARCHYVUOTAS } }, relations: ['kursas'] });
    const manoKursuSarasas = manoKursai.map((d) => ({ id_kursas: d.fk_kursas, pavadinimas: d.kursas.pavadinimas }));

    let eilutes: { id: number; vardas: string; xp: number }[];
    let kursas: { id_kursas: number; pavadinimas: string } | null = null;

    if (kursoId === 'platforma') {
      const studentai = await this.db.getRepository(Studentas).find();
      const aktyvus = new Set((await this.db.query('SELECT id_naudotojas FROM naudotojas')).map((r: any) => r.id_naudotojas));
      eilutes = studentai.filter((s) => aktyvus.has(s.id_naudotojas))
        .map((s) => ({ id: s.id_naudotojas, vardas: `${s.vardas} ${s.pavarde}`, xp: s.pazangos_taskai }));
    } else {
      if (manoKursai.length === 0) throw new BadRequestException('Kurso lyderių lentelė rodoma tik užsiregistravus į kursą');
      let fk_kursas = manoKursai[0].fk_kursas;
      if (kursoId) {
        fk_kursas = Number(kursoId);
        if (!manoKursai.some((d) => d.fk_kursas === fk_kursas)) throw new BadRequestException('Jūs nesate užsiregistravę į šį kursą');
      }
      const k = await this.db.getRepository(Kursas).findOneByOrFail({ id_kursas: fk_kursas });
      kursas = { id_kursas: k.id_kursas, pavadinimas: k.pavadinimas };
      const dalyviai = await this.db.getRepository(Dalyvis).find({ where: { fk_kursas, busena: Not(REGISTRACIJOS_BUSENA.NUTRAUKTA) }, relations: ['studentas'] });
      eilutes = [];
      for (const d of dalyviai) {
        eilutes.push({ id: d.fk_studentas, vardas: `${d.studentas.vardas} ${d.studentas.pavarde}`, xp: (await this.kursoRezultatai(d.fk_studentas, fk_kursas)).kursoXp });
      }
    }

    const surikiuoti = eilutes.sort((a, b) => b.xp - a.xp).map((e, i) => ({ ...e, vieta: i + 1, as: e.id === as.id }));
    return {
      tipas: kursoId === 'platforma' ? 'platforma' : 'kursas',
      kursas,
      manoKursai: manoKursuSarasas,
      lyderiai: surikiuoti.slice(0, 10),
      manoVieta: surikiuoti.find((e) => e.as) ?? null,
    };
  }
}
