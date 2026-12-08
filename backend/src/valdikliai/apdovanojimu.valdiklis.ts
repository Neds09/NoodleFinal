// Apdovanojimų valdiklis (Aistis Šimoliūnas)
// PA: Skirti apdovanojimus
import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import { NEARCHYVUOTAS } from '../bendra/prieiga';
import { z } from 'zod';
import { siandien, tikrinti } from '../bendra/pagalba';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { Apdovanojimas, Dalyvis, GautasApdovanojimas, Kursas, KURSO_BUSENA, REGISTRACIJOS_BUSENA } from '../modeliai';
import { PazangosValdiklis } from './pazangos.valdiklis';

// Galimi kriterijai. Kriterijus DB saugomas kaip tekstas „KODAS:riba“, pvz. „BAIGTUMAS:100“.
export const KRITERIJAI = [
  { kodas: 'BAIGTUMAS', aprasymas: 'Kurso baigtumas ne mažesnis nei (%)' },
  { kodas: 'TESTAI', aprasymas: 'Išspręstų testų skaičius ne mažesnis nei' },
  { kodas: 'UZDUOTYS', aprasymas: 'Pateiktų užduočių skaičius ne mažesnis nei' },
  { kodas: 'VIDURKIS', aprasymas: 'Darbų vidurkis ne mažesnis nei (%)' },
];

const apdovanojimoSchema = z.object({
  pavadinimas: z.string().trim().min(3, 'pavadinimas per trumpas').max(255),
  kriterijus: z.string().regex(/^(BAIGTUMAS|TESTAI|UZDUOTYS|VIDURKIS):\d+$/, 'netinkamas kriterijus'),
  suteikiami_taskai: z.number().int().min(1, 'taškų skaičius turi būti teigiamas'),
  fk_kursas: z.number().int(),
});

@Controller('apdovanojimai')
export class ApdovanojimuValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis) {}

  // Apdovanojimų valdymo lango duomenys
  @Get()
  @Role('Administratorius')
  async sarasas() {
    const apdovanojimai = await this.db.getRepository(Apdovanojimas).find({ where: { kursas: { busena: NEARCHYVUOTAS } }, relations: ['kursas'], order: { id_apdovanojimas: 'ASC' } });
    const gauti = await this.db.getRepository(GautasApdovanojimas).find({
      relations: ['apdovanojimas', 'studentas'], order: { id_gautas_apdovanojimas: 'DESC' }, take: 15,
    });
    const kursai = await this.db.getRepository(Kursas).find({ where: { busena: KURSO_BUSENA.PASKELBTAS }, order: { pavadinimas: 'ASC' } });
    return {
      kriterijai: KRITERIJAI,
      kursai: kursai.map((k) => ({ id_kursas: k.id_kursas, pavadinimas: k.pavadinimas })),
      apdovanojimai: await Promise.all(
        apdovanojimai.map(async (a) => ({
          ...a, kursas: a.kursas.pavadinimas,
          gavusiuSkaicius: await this.db.getRepository(GautasApdovanojimas).countBy({ fk_apdovanojimas: a.id_apdovanojimas }),
        })),
      ),
      paskutiniaiGauti: gauti.map((g) => ({
        studentas: `${g.studentas.vardas} ${g.studentas.pavarde}`, apdovanojimas: g.apdovanojimas.pavadinimas, data: g.suteikimo_data,
      })),
    };
  }

  @Post()
  @Role('Administratorius')
  async sukurti(@Body() body: unknown) {
    const duomenys = tikrinti(apdovanojimoSchema, body);
    await this.db.getRepository(Apdovanojimas).save(duomenys);
    return { pranesimas: 'Apdovanojimas sukurtas' };
  }

  @Delete(':id')
  @Role('Administratorius')
  async salinti(@Param('id', ParseIntPipe) id: number) {
    await this.db.getRepository(Apdovanojimas).delete({ id_apdovanojimas: id });
    return { pranesimas: 'Apdovanojimas pašalintas' };
  }

  // PA „Skirti apdovanojimus“ – patikrinami visi kurso dalyviai pagal kiekvieno apdovanojimo kriterijų
  @Post('skyrimas')
  @Role('Administratorius')
  async skirti(@Naudotojas() as: PrisijungesNaudotojas) {
    const apdovanojimai = await this.db.getRepository(Apdovanojimas).find({ where: { kursas: { busena: NEARCHYVUOTAS } } });
    const skirta: { studentas: string; apdovanojimas: string; taskai: number }[] = [];

    for (const apdovanojimas of apdovanojimai) {
      const [kodas, riba] = apdovanojimas.kriterijus.split(':');
      // Nutrauktos registracijos (taip pat pašalintų naudotojų) nevertinamos
      const dalyviai = await this.db.getRepository(Dalyvis).find({
        where: { fk_kursas: apdovanojimas.fk_kursas, busena: Not(REGISTRACIJOS_BUSENA.NUTRAUKTA) }, relations: ['studentas'],
      });

      for (const dalyvis of dalyviai) {
        const jauTuri = await this.db.getRepository(GautasApdovanojimas).existsBy({
          fk_apdovanojimas: apdovanojimas.id_apdovanojimas, fk_studentas: dalyvis.fk_studentas,
        });
        if (jauTuri) continue;

        const rezultatai = await this.pazanga.kursoRezultatai(dalyvis.fk_studentas, dalyvis.fk_kursas);
        let reiksme = 0;
        if (kodas === 'BAIGTUMAS') reiksme = rezultatai.baigtumoProcentas;
        if (kodas === 'TESTAI') reiksme = rezultatai.testai.filter((t) => t.balas !== null).length;
        if (kodas === 'UZDUOTYS') reiksme = rezultatai.uzduotys.filter((u) => u.busena !== null).length;
        if (kodas === 'VIDURKIS') reiksme = rezultatai.vidurkisProc ?? 0;
        if (reiksme < Number(riba)) continue;

        await this.db.getRepository(GautasApdovanojimas).save({
          suteikimo_data: siandien(),
          fk_apdovanojimas: apdovanojimas.id_apdovanojimas,
          fk_studentas: dalyvis.fk_studentas,
          fk_administratorius: as.id,
        });
        await this.pazanga.pridetiTasku(dalyvis.fk_studentas, apdovanojimas.suteikiami_taskai);
        skirta.push({
          studentas: `${dalyvis.studentas.vardas} ${dalyvis.studentas.pavarde}`,
          apdovanojimas: apdovanojimas.pavadinimas,
          taskai: apdovanojimas.suteikiami_taskai,
        });
      }
    }
    if (apdovanojimai.length === 0) throw new BadRequestException('Nėra sukurtų apdovanojimų');
    return { skirta };
  }
}
