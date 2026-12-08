// Rizikos vertinimo valdiklis (Aistis Šimoliūnas)
// PA: Nustatyti rizikos studentus.
// Rizikos balas (0–100) skaičiuojamas pagal aktyvumą (paskutinį prisijungimą ar veiklą kurse),
// pažangos tempą (baigtumas, palyginti su jau praėjusiais terminais), testų ir užduočių rezultatus
// ir praleistus terminus. Studentai, kurių balas ≥ RIZIKOS_RIBA, pateikiami kaip rizikos studentai.
import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { siandien } from '../bendra/pagalba';
import { NEARCHYVUOTAS, rastiKursa } from '../bendra/prieiga';
import { RIZIKOS_RIBA, rizikosBalas } from '../bendra/skaiciavimai';
import { Role } from '../bendra/teises';
import { Dalyvis, REGISTRACIJOS_BUSENA } from '../modeliai';
import { ElPastoSasaja } from '../sasajos/el-pasto.sasaja';
import { PazangosValdiklis } from './pazangos.valdiklis';

@Controller('rizika')
export class RizikosVertinimoValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis, private elPastas: ElPastoSasaja) {}

  @Get()
  @Role('Administratorius')
  async nustatyti(@Query('kursas') kursoId: string) {
    const kursas = await rastiKursa(this.db, Number(kursoId));
    const dalyviai = await this.db.getRepository(Dalyvis).find({
      where: { fk_kursas: kursas.id_kursas, busena: REGISTRACIJOS_BUSENA.AKTYVI }, relations: ['studentas'],
    });
    const diena = siandien();

    const visi = [];
    for (const dalyvis of dalyviai) {
      const r = await this.pazanga.kursoRezultatai(dalyvis.fk_studentas, dalyvis.fk_kursas);
      // Darbai, kurių terminas jau praėjo
      const praejeTestai = r.testai.filter((t) => t.uzdarymo_data < diena);
      const praejusiosUzduotys = r.uzduotys.filter((u) => u.uzdarymo_data < diena);
      const visoDarbu = r.testai.length + r.uzduotys.length;
      const tiketinasBaigtumas = visoDarbu ? ((praejeTestai.length + praejusiosUzduotys.length) / visoDarbu) * 100 : 0;
      const praleistiTerminai = praejeTestai.filter((t) => t.balas === null).length
        + praejusiosUzduotys.filter((u) => u.busena === null || u.busena === 'Vėluojama').length;

      const { balas, priezastys } = rizikosBalas({
        neaktyvusDienu: Math.floor((Date.now() - new Date(dalyvis.paskutinis_aktyvumas).getTime()) / 86400000),
        baigtumas: r.baigtumoProcentas,
        tiketinasBaigtumas,
        vidurkisProc: r.vidurkisProc,
        praleistiTerminai,
      });
      dalyvis.rizikos_lygis = balas;
      await this.db.getRepository(Dalyvis).save(dalyvis);
      visi.push({
        id_dalyvis: dalyvis.id_dalyvis,
        studentas: `${dalyvis.studentas.vardas} ${dalyvis.studentas.pavarde}`,
        rizikos_lygis: balas,
        priezastis: priezastys.join(', ') || '–',
      });
    }

    // [yra studentų, viršijusių rizikos ribą] – surikiuojami pagal rizikos balą; kitaip – pranešimas, kad jų nėra
    const rizikos = visi.filter((d) => d.rizikos_lygis >= RIZIKOS_RIBA).sort((a, b) => b.rizikos_lygis - a.rizikos_lygis);
    return {
      kursas: { id_kursas: kursas.id_kursas, pavadinimas: kursas.pavadinimas },
      riba: RIZIKOS_RIBA,
      ivertintaStudentu: visi.length,
      dalyviai: rizikos,
    };
  }

  // Įspėjimų siuntimas pasirinktiems studentams per El. pašto sąsają
  @Post('ispejimai')
  @Role('Administratorius')
  async ispeti(@Body() body: { dalyviai?: number[] }) {
    const id = Array.isArray(body.dalyviai) ? body.dalyviai.map(Number) : [];
    if (id.length === 0) throw new BadRequestException('Pasirinkite bent vieną studentą');
    const dalyviai = await this.db.getRepository(Dalyvis).find({ where: { id_dalyvis: In(id), kursas: { busena: NEARCHYVUOTAS } }, relations: ['studentas', 'kursas'] });
    for (const d of dalyviai) {
      await this.elPastas.siusti(
        d.studentas.elektroninis_pastas,
        `Įspėjimas dėl kurso „${d.kursas.pavadinimas}“`,
        `Sveiki, ${d.studentas.vardas},\n\npastebėjome, kad kurso „${d.kursas.pavadinimas}“ pažanga sulėtėjo ` +
          `(baigta ${d.baigtumo_procentas} %). Prisijunkite prie Noodle ir tęskite mokymąsi!`,
      );
    }
    return { pranesimas: `Išsiųsta įspėjimų: ${dalyviai.length}` };
  }
}
