// Sertifikatų valdiklis (Matas Adomaitis)
// PA: Išduoti sertifikatą, Patikrinti sertifikatą
import { BadRequestException, Body, Controller, ForbiddenException, Get, NotFoundException, Param, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { DataSource } from 'typeorm';
import { NEARCHYVUOTAS } from '../bendra/prieiga';
import { siandien } from '../bendra/pagalba';
import { galutinisPazymys } from '../bendra/skaiciavimai';
import { sukurtiSertifikatoPdf } from '../bendra/sertifikato-pdf';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { Dalyvis, REGISTRACIJOS_BUSENA, Sertifikatas } from '../modeliai';
import { ElPastoSasaja } from '../sasajos/el-pasto.sasaja';
import { PazangosValdiklis } from './pazangos.valdiklis';

@Controller('sertifikatai')
export class SertifikatuValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis, private elPastas: ElPastoSasaja) {}

  // Sertifikato išdavimo langas: visi kursų dalyviai (studentas + kursas) su baigtumu ir išduoti sertifikatai
  @Get('dalyviai')
  @Role('Administratorius')
  async dalyviai() {
    const dalyviai = await this.db.getRepository(Dalyvis).find({
      where: { kursas: { busena: NEARCHYVUOTAS } }, relations: ['studentas', 'kursas', 'registracijosBusena'], order: { id_dalyvis: 'ASC' },
    });
    const sarasas = [];
    for (const d of dalyviai) {
      const turi = await this.db.getRepository(Sertifikatas).existsBy({ fk_studentas: d.fk_studentas, fk_kursas: d.fk_kursas });
      sarasas.push({
        id_dalyvis: d.id_dalyvis, studentas: `${d.studentas.vardas} ${d.studentas.pavarde}`, kursas: d.kursas.pavadinimas,
        baigtumo_procentas: d.baigtumo_procentas, registracija: d.registracijosBusena.name, turiSertifikata: turi,
      });
    }
    const isduoti = await this.db.getRepository(Sertifikatas).find({
      where: { kursas: { busena: NEARCHYVUOTAS } }, relations: ['studentas', 'kursas'], order: { id_sertifikatas: 'DESC' },
    });
    return {
      dalyviai: sarasas,
      isduoti: isduoti.map((s) => ({
        unikalus_kodas: s.unikalus_kodas, studentas: `${s.studentas.vardas} ${s.studentas.pavarde}`,
        kursas: s.kursas.pavadinimas, isdavimo_data: s.isdavimo_data, galutinis_pazymys: s.galutinis_pazymys,
      })),
    };
  }

  // PA „Išduoti sertifikatą“: tikrinami kurso reikalavimai (visi užsiėmimai baigti) ir ar sertifikatas dar neišduotas,
  // apskaičiuojamas galutinis pažymys, sukuriamas įrašas su unikaliu kodu, sugeneruojamas PDF su QR kodu ir
  // išsiunčiamas studentui
  @Post()
  @Role('Administratorius')
  async isduoti(@Body() body: { id_dalyvis?: number }) {
    const dalyvis = await this.db.getRepository(Dalyvis).findOne({
      where: { id_dalyvis: Number(body.id_dalyvis), kursas: { busena: NEARCHYVUOTAS } }, relations: ['studentas', 'kursas'],
    });
    if (!dalyvis) throw new NotFoundException('Dalyvis nerastas');

    const rezultatai = await this.pazanga.kursoRezultatai(dalyvis.fk_studentas, dalyvis.fk_kursas);
    if (rezultatai.uzsiemimuSuDarbais === 0 || rezultatai.baigtaUzsiemimu < rezultatai.uzsiemimuSuDarbais) {
      throw new BadRequestException(
        `Kurso reikalavimai neįvykdyti: baigta užsiėmimų ${rezultatai.baigtaUzsiemimu} iš ${rezultatai.uzsiemimuSuDarbais}`,
      );
    }
    if (await this.db.getRepository(Sertifikatas).existsBy({ fk_studentas: dalyvis.fk_studentas, fk_kursas: dalyvis.fk_kursas })) {
      throw new BadRequestException('Sertifikatas jau išduotas');
    }

    const kiekis = await this.db.getRepository(Sertifikatas).count();
    const kodas = `NDL-${new Date().getFullYear()}-${String(kiekis + 1).padStart(4, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const sertifikatas = await this.db.getRepository(Sertifikatas).save({
      unikalus_kodas: kodas,
      isdavimo_data: siandien(),
      galutinis_pazymys: galutinisPazymys(rezultatai.vidurkisProc),
      fk_studentas: dalyvis.fk_studentas,
      fk_kursas: dalyvis.fk_kursas,
    });
    dalyvis.busena = REGISTRACIJOS_BUSENA.BAIGTA;
    await this.db.getRepository(Dalyvis).save(dalyvis);

    const pdf = await sukurtiSertifikatoPdf({
      kodas, savininkas: `${dalyvis.studentas.vardas} ${dalyvis.studentas.pavarde}`, kursas: dalyvis.kursas.pavadinimas,
      data: sertifikatas.isdavimo_data, pazymys: sertifikatas.galutinis_pazymys,
    });
    await this.elPastas.siusti(
      dalyvis.studentas.elektroninis_pastas, 'Jums išduotas sertifikatas',
      `Sveikiname baigus kursą „${dalyvis.kursas.pavadinimas}“! Sertifikatas pridėtas (PDF). Kodas: ${kodas}`,
      [{ filename: `sertifikatas-${kodas}.pdf`, content: pdf }],
    );
    return { pranesimas: 'Sertifikatas išduotas ir išsiųstas studentui', unikalus_kodas: kodas };
  }

  // Sertifikato PDF atsisiuntimas (savininkui arba administratoriui)
  @Get(':kodas/pdf')
  @Role('Studentas')
  async pdf(@Naudotojas() as: PrisijungesNaudotojas, @Param('kodas') kodas: string, @Res() res: Response) {
    const s = await this.db.getRepository(Sertifikatas).findOne({ where: { unikalus_kodas: kodas }, relations: ['studentas', 'kursas'] });
    if (!s) throw new NotFoundException('Sertifikatas nerastas');
    if (s.fk_studentas !== as.id && as.role !== 'Administratorius') throw new ForbiddenException();
    const pdf = await sukurtiSertifikatoPdf({
      kodas: s.unikalus_kodas, savininkas: `${s.studentas.vardas} ${s.studentas.pavarde}`, kursas: s.kursas.pavadinimas,
      data: s.isdavimo_data, pazymys: s.galutinis_pazymys,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sertifikatas-${s.unikalus_kodas}.pdf"`);
    res.send(pdf);
  }

  // PA „Patikrinti sertifikatą“ (kodas įvedamas arba gaunamas iš QR nuorodos) – pasiekiama ir svečiui
  @Get(':kodas')
  async patikrinti(@Param('kodas') kodas: string) {
    const s = await this.db.getRepository(Sertifikatas).findOne({ where: { unikalus_kodas: kodas.trim().toUpperCase() }, relations: ['studentas', 'kursas'] });
    if (!s) throw new NotFoundException('Sertifikatas negaliojantis – toks kodas nerastas');
    return {
      unikalus_kodas: s.unikalus_kodas,
      savininkas: `${s.studentas.vardas} ${s.studentas.pavarde}`,
      kursas: s.kursas.pavadinimas,
      isdavimo_data: s.isdavimo_data,
      galutinis_pazymys: s.galutinis_pazymys,
    };
  }
}
