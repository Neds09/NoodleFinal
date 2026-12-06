// Užsiėmimų valdiklis (Nedas Liutkus)
// PA: Įkelti mokomąją medžiagą. Taip pat pateikia Kurso užsiėmimų sąrašo lango duomenis.
import {
  BadRequestException, Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post, Res, UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { FAILU_APLANKAS, issaugotiFaila, MAKSIMALUS_DYDIS, pradinisPavadinimas } from '../bendra/failai';
import { kursoIdPagalUzsiemima, tikrintiPrieiga, tikrintiSavininka } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { BANDYMO_BUSENA, Klausimas, Sprendimas, TestoBandymas, Uzsiemimas } from '../modeliai';

// Vaizdo įrašai, dokumentai, pateiktys, tekstinis turinys (.txt, .md rodomi tiesiai lange), paveikslėliai, archyvai
const MEDZIAGOS_PLETINIAI = ['.mp4', '.webm', '.pdf', '.docx', '.pptx', '.xlsx', '.txt', '.md', '.png', '.jpg', '.zip'];

@Controller()
export class UzsiemimuValdiklis {
  constructor(private db: DataSource) {}

  // Kurso užsiėmimų sąrašo langas: užsiėmimai su medžiaga, testais ir užduotimis
  @Get('kursai/:id/uzsiemimai')
  @Role('Studentas')
  async sarasas(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    // Studento vaizdas rodomas kurso dalyviui (ir aukštesnės rolės naudotojui, užsiregistravusiam į kursą);
    // kurso dėstytojui ir neužsiregistravusiam administratoriui – peržiūros vaizdas
    const { kursas, savininkas, studentoVaizdas } = await tikrintiPrieiga(this.db, id, as);
    const uzsiemimai = await this.db.getRepository(Uzsiemimas).find({
      where: { fk_kursas: id },
      relations: ['testai', 'uzduotys'],
      order: { eiles_numeris: 'ASC', testai: { id_testas: 'ASC' }, uzduotys: { id_uzduotis: 'ASC' } },
    });

    const rezultatas = [];
    for (const u of uzsiemimai) {
      const testai = [];
      for (const t of u.testai) {
        const klausimai = await this.db.getRepository(Klausimas).findBy({ fk_testas: t.id_testas });
        const irasas: any = {
          id_testas: t.id_testas, pavadinimas: t.pavadinimas, atidarymo_data: t.atidarymo_data, uzdarymo_data: t.uzdarymo_data,
          laiko_limitas: t.laiko_limitas, bandymu_kiekis: t.bandymu_kiekis,
          maksimalus: klausimai.reduce((s, k) => s + k.maksimalus_ivertinimas, 0),
        };
        if (studentoVaizdas) {
          const bandymai = await this.db.getRepository(TestoBandymas).findBy({ fk_testas: t.id_testas, fk_studentas: as.id });
          const baigti = bandymai.filter((b) => b.busena !== BANDYMO_BUSENA.VYKSTA);
          irasas.panaudotaBandymu = bandymai.length;
          irasas.geriausias = baigti.length ? Math.max(...baigti.map((b) => b.bendras_ivertinimas ?? 0)) : null;
        } else {
          irasas.bandymuSkaicius = await this.db.getRepository(TestoBandymas).countBy({ fk_testas: t.id_testas });
        }
        testai.push(irasas);
      }

      const uzduotys = [];
      for (const z of u.uzduotys) {
        const irasas: any = {
          id_uzduotis: z.id_uzduotis, pavadinimas: z.pavadinimas, uzdarymo_data: z.uzdarymo_data, maksimalus_ivertinimas: z.maksimalus_ivertinimas,
        };
        if (studentoVaizdas) {
          const sprendimas = await this.db.getRepository(Sprendimas).findOne({
            where: { fk_uzduotis: z.id_uzduotis, fk_studentas: as.id }, relations: ['sprendimoBusena'],
          });
          irasas.manoBusena = sprendimas?.sprendimoBusena.name ?? null;
          irasas.manoIvertinimas = sprendimas?.ivertinimas ?? null;
        } else {
          irasas.sprendimuSkaicius = await this.db.getRepository(Sprendimas).countBy({ fk_uzduotis: z.id_uzduotis });
        }
        uzduotys.push(irasas);
      }

      rezultatas.push({
        id_uzsiemimas: u.id_uzsiemimas,
        pavadinimas: u.pavadinimas,
        eiles_numeris: u.eiles_numeris,
        medziaga: u.mokomoji_medziaga ? pradinisPavadinimas(u.mokomoji_medziaga) : null,
        testai,
        uzduotys,
      });
    }
    return { kursas: { id_kursas: kursas.id_kursas, pavadinimas: kursas.pavadinimas }, savininkas, studentoVaizdas, uzsiemimai: rezultatas };
  }

  // Naujo užsiėmimo pridėjimas kurse
  @Post('kursai/:id/uzsiemimai')
  @Role('Dėstytojas')
  async pridetiUzsiemima(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: { pavadinimas?: string }) {
    await tikrintiSavininka(this.db, id, as);
    const pavadinimas = String(body.pavadinimas ?? '').trim();
    if (pavadinimas.length < 2) throw new BadRequestException('Įveskite užsiėmimo pavadinimą');
    const kiekis = await this.db.getRepository(Uzsiemimas).countBy({ fk_kursas: id });
    await this.db.getRepository(Uzsiemimas).save({ pavadinimas, eiles_numeris: kiekis + 1, fk_kursas: id });
    return { pranesimas: 'Užsiėmimas pridėtas' };
  }

  // PA „Įkelti mokomąją medžiagą“
  @Post('uzsiemimai/:id/medziaga')
  @Role('Dėstytojas')
  @UseInterceptors(FileInterceptor('failas', { limits: { fileSize: MAKSIMALUS_DYDIS } }))
  async ikeltiMedziaga(
    @Naudotojas() as: PrisijungesNaudotojas,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() failas: Express.Multer.File | undefined,
  ) {
    await tikrintiSavininka(this.db, await kursoIdPagalUzsiemima(this.db, id), as);
    if (!failas) throw new BadRequestException('Pasirinkite failą');
    const pavadinimas = issaugotiFaila(failas, MEDZIAGOS_PLETINIAI);
    await this.db.getRepository(Uzsiemimas).update({ id_uzsiemimas: id }, { mokomoji_medziaga: pavadinimas });
    return { pranesimas: 'Medžiaga įkelta', failas: pradinisPavadinimas(pavadinimas) };
  }

  // Mokomosios medžiagos atsisiuntimas
  @Get('uzsiemimai/:id/medziaga')
  @Role('Studentas')
  async atsisiustiMedziaga(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const uzsiemimas = await this.db.getRepository(Uzsiemimas).findOneBy({ id_uzsiemimas: id });
    if (!uzsiemimas?.mokomoji_medziaga) throw new NotFoundException('Medžiaga neįkelta');
    await tikrintiPrieiga(this.db, uzsiemimas.fk_kursas, as);
    res.download(join(FAILU_APLANKAS, uzsiemimas.mokomoji_medziaga), pradinisPavadinimas(uzsiemimas.mokomoji_medziaga));
  }
}
