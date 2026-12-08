// Statistikos valdiklis (Aistis Šimoliūnas)
// PA: Peržiūrėti kurso statistiką. Taip pat visos platformos statistika administratoriui.
import { Controller, ForbiddenException, Get, Param, ParseIntPipe } from '@nestjs/common';
import { DataSource, In, MoreThan } from 'typeorm';
import { suapvalinti } from '../bendra/pagalba';
import { NEARCHYVUOTAS, rastiKursa } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import {
  Atsakymas, BANDYMO_BUSENA, Dalyvis, Kursas, KURSO_BUSENA, Naudotojas as NaudotojasModelis,
  REGISTRACIJOS_BUSENA, Sprendimas, Testas, TestoBandymas, Uzduotis, Uzsiemimas,
} from '../modeliai';
import { PazangosValdiklis } from './pazangos.valdiklis';

function vidurkis(skaiciai: number[]): number | null {
  return skaiciai.length ? suapvalinti(skaiciai.reduce((a, b) => a + b, 0) / skaiciai.length) : null;
}

@Controller()
export class StatistikosValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis) {}

  // PA „Peržiūrėti kurso statistiką“: registracijų kiekis, baigimo vidurkis, sunkiausi užsiėmimai,
  // užduotys ir testų klausimai
  @Get('kursai/:id/statistika')
  @Role('Dėstytojas')
  async statistika(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const kursas = await rastiKursa(this.db, id);
    if (as.role !== 'Administratorius' && kursas.fk_destytojas !== as.id) throw new ForbiddenException('Tai ne jūsų kursas');

    const dalyviai = await this.db.getRepository(Dalyvis).findBy({ fk_kursas: id });
    const registracijos = {
      viso: dalyviai.length,
      aktyvios: dalyviai.filter((d) => d.busena === REGISTRACIJOS_BUSENA.AKTYVI).length,
      baigusiu: dalyviai.filter((d) => d.busena === REGISTRACIJOS_BUSENA.BAIGTA || d.baigtumo_procentas >= 100).length,
      vidutinisBaigtumas: vidurkis(dalyviai.map((d) => d.baigtumo_procentas)) ?? 0,
    };

    // Sunkiausi užsiėmimai (pamokos) – mažiausia dalis dalyvių juos baigė
    const uzsiemimai = await this.db.getRepository(Uzsiemimas).find({ where: { fk_kursas: id }, order: { eiles_numeris: 'ASC' } });
    const baigtumas: Record<number, number> = {};
    for (const d of dalyviai) {
      const r = await this.pazanga.kursoRezultatai(d.fk_studentas, id);
      for (const u of r.uzsiemimai) if (u.baigtas) baigtumas[u.id_uzsiemimas] = (baigtumas[u.id_uzsiemimas] ?? 0) + 1;
    }
    const uzsiemimuStatistika = [];
    for (const u of uzsiemimai) {
      const turiDarbu = (await this.db.getRepository(Testas).countBy({ fk_uzsiemimas: u.id_uzsiemimas }))
        + (await this.db.getRepository(Uzduotis).countBy({ fk_uzsiemimas: u.id_uzsiemimas }));
      if (!turiDarbu || dalyviai.length === 0) continue;
      uzsiemimuStatistika.push({ pavadinimas: u.pavadinimas, baigusiuProc: suapvalinti(((baigtumas[u.id_uzsiemimas] ?? 0) / dalyviai.length) * 100) });
    }
    const sunkiausiUzsiemimai = [...uzsiemimuStatistika].sort((a, b) => a.baigusiuProc - b.baigusiuProc).slice(0, 3);

    const uzsiemimuId = uzsiemimai.map((u) => u.id_uzsiemimas);

    // Testų rezultatai ir sunkiausi klausimai
    const testai = await this.db.getRepository(Testas).find({ where: { fk_uzsiemimas: In(uzsiemimuId) }, relations: ['klausimai'] });
    const testuStatistika = [];
    const klausimuStatistika = [];
    for (const testas of testai) {
      const maksimalus = testas.klausimai.reduce((s, k) => s + k.maksimalus_ivertinimas, 0);
      const bandymai = await this.db.getRepository(TestoBandymas).findBy({
        fk_testas: testas.id_testas, busena: In([BANDYMO_BUSENA.BAIGTAS, BANDYMO_BUSENA.LAIKAS_BAIGESI]),
      });
      testuStatistika.push({
        id_testas: testas.id_testas,
        pavadinimas: testas.pavadinimas,
        bandymu: bandymai.length,
        sprendusiuStudentu: new Set(bandymai.map((b) => b.fk_studentas)).size,
        vidurkisProc: vidurkis(bandymai.map((b) => ((b.bendras_ivertinimas ?? 0) / (maksimalus || 1)) * 100)),
      });
      for (const klausimas of testas.klausimai) {
        const atsakymai = (await this.db.getRepository(Atsakymas).findBy({ fk_klausimas: klausimas.id_klausimas })).filter((a) => a.ivertinimas !== null);
        if (atsakymai.length === 0) continue;
        klausimuStatistika.push({
          testas: testas.pavadinimas,
          klausimas: klausimas.tekstas,
          atsakymu: atsakymai.length,
          vidurkisProc: vidurkis(atsakymai.map((a) => (a.ivertinimas! / klausimas.maksimalus_ivertinimas) * 100)) ?? 0,
        });
      }
    }
    klausimuStatistika.sort((a, b) => a.vidurkisProc - b.vidurkisProc);

    // Užduočių rezultatai
    const uzduotys = await this.db.getRepository(Uzduotis).findBy({ fk_uzsiemimas: In(uzsiemimuId) });
    const uzduotiesStatistika = [];
    for (const uzduotis of uzduotys) {
      const sprendimai = await this.db.getRepository(Sprendimas).findBy({ fk_uzduotis: uzduotis.id_uzduotis });
      const ivertinti = sprendimai.filter((s) => s.ivertinimas !== null);
      uzduotiesStatistika.push({
        pavadinimas: uzduotis.pavadinimas,
        pateikta: sprendimai.length,
        ivertinta: ivertinti.length,
        vidurkisProc: vidurkis(ivertinti.map((s) => (s.ivertinimas! / uzduotis.maksimalus_ivertinimas) * 100)),
      });
    }
    const sunkiausiosUzduotys = uzduotiesStatistika.filter((u) => u.vidurkisProc !== null).sort((a, b) => a.vidurkisProc! - b.vidurkisProc!);

    return {
      kursas: { id_kursas: kursas.id_kursas, pavadinimas: kursas.pavadinimas },
      registracijos,
      uzsiemimai: uzsiemimuStatistika,
      sunkiausiUzsiemimai,
      testai: testuStatistika,
      sunkiausiKlausimai: klausimuStatistika.slice(0, 3),
      uzduotys: uzduotiesStatistika,
      sunkiausiosUzduotys: sunkiausiosUzduotys.slice(0, 3),
    };
  }

  private async esamuRoliu(lentele: 'studentas' | 'destytojas' | 'administratorius'): Promise<number> {
    const [{ kiekis }] = await this.db.query(
      `SELECT COUNT(*)::int AS kiekis FROM ${lentele} r JOIN naudotojas n ON n.id_naudotojas = r.id_naudotojas`,
    );
    return kiekis;
  }

  // Visos platformos statistika administratoriui (Administravimo langas)
  @Get('statistika/platforma')
  @Role('Administratorius')
  async platforma() {
    const pries30 = new Date(Date.now() - 30 * 86400000);
    const naudotojai = await this.db.getRepository(NaudotojasModelis).find();
    const aktyvus = new Set((await this.db.getRepository(Dalyvis).findBy({ paskutinis_aktyvumas: MoreThan(pries30), kursas: { busena: NEARCHYVUOTAS } })).map((d) => d.fk_studentas));
    const kursai = await this.db.getRepository(Kursas).find({ where: { busena: KURSO_BUSENA.PASKELBTAS } });
    const populiariausi = [];
    for (const k of kursai) populiariausi.push({ id_kursas: k.id_kursas, pavadinimas: k.pavadinimas, dalyviu: await this.db.getRepository(Dalyvis).countBy({ fk_kursas: k.id_kursas }) });
    populiariausi.sort((a, b) => b.dalyviu - a.dalyviu);

    return {
      naudotoju: naudotojai.length,
      // Rolių skaičiai – tik esamų (nepašalintų) naudotojų
      studentu: await this.esamuRoliu('studentas'),
      destytoju: await this.esamuRoliu('destytojas'),
      administratoriu: await this.esamuRoliu('administratorius'),
      aktyviu30d: aktyvus.size,
      paskelbtuKursu: kursai.length,
      laukianciuKursu: await this.db.getRepository(Kursas).countBy({ busena: KURSO_BUSENA.LAUKIA_PATVIRTINIMO }),
      registraciju: await this.db.getRepository(Dalyvis).count(),
      populiariausiKursai: populiariausi.slice(0, 5),
    };
  }
}
