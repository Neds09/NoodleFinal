// Užduočių valdiklis (Antanas Nojus Dauderis)
// PA: Pateikti užduotį, Sukurti užduotį, Redaguoti užduotį, Šalinti užduotį, Įvertinti užduotį
import {
  BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, NotFoundException, Param,
  ParseIntPipe, Post, Put, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { join } from 'path';
import { DataSource, Not } from 'typeorm';
import { z } from 'zod';
import { FAILU_APLANKAS, issaugotiFaila, MAKSIMALUS_DYDIS, pradinisPavadinimas } from '../bendra/failai';
import { siandien, tikrinti } from '../bendra/pagalba';
import { arVeluoja, XP } from '../bendra/skaiciavimai';
import { kursoIdPagalUzsiemima, rastiUzduoti, tikrintiDalyvi, tikrintiPrieiga, tikrintiSavininka } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { Sprendimas, SPRENDIMO_BUSENA, Studentas, Uzduotis } from '../modeliai';
import { ElPastoSasaja } from '../sasajos/el-pasto.sasaja';
import { PazangosValdiklis } from './pazangos.valdiklis';

const SPRENDIMO_PLETINIAI = ['.pdf', '.docx', '.zip', '.txt', '.md', '.py', '.js', '.ts', '.java', '.c', '.cpp', '.cs', '.html', '.css', '.sql', '.png', '.jpg'];

const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data turi būti formatu YYYY-MM-DD');
const uzduotiesSchema = z.object({
  pavadinimas: z.string().trim().min(3, 'pavadinimas per trumpas').max(255),
  aprasymas: z.string().trim().min(10, 'aprašymas per trumpas').max(255),
  atidarymo_data: data,
  uzdarymo_data: data,
  maksimalus_ivertinimas: z.number().int().min(1, 'maksimalus balas turi būti teigiamas').max(100),
});

const vertinimoSchema = z.object({
  ivertinimas: z.number().min(0, 'balas negali būti neigiamas'),
  komentaras: z.string().trim().max(255).optional(),
  vertino_di: z.boolean().default(false),
});

// Sprendimo būsena pagal pateikimo laiką ir terminą
function sprendimoBusena(pateikimoData: Date, uzdarymoData: string): number {
  return arVeluoja(pateikimoData, uzdarymoData) ? SPRENDIMO_BUSENA.VELUOJAMA : SPRENDIMO_BUSENA.PATEIKTA;
}

@Controller()
export class UzduociuValdiklis {
  constructor(private db: DataSource, private pazanga: PazangosValdiklis, private elPastas: ElPastoSasaja) {}

  // PA „Sukurti užduotį“
  @Post('uzsiemimai/:id/uzduotys')
  @Role('Dėstytojas')
  async sukurti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const fk_kursas = await kursoIdPagalUzsiemima(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    const duomenys = tikrinti(uzduotiesSchema, body);
    // Sekų diagramos 2.14 sąlyga: terminas ateityje, balas > 0 (balas tikrinamas schemoje)
    if (duomenys.uzdarymo_data < siandien()) throw new BadRequestException('Terminas turi būti ateityje');
    if (duomenys.uzdarymo_data < duomenys.atidarymo_data) throw new BadRequestException('Terminas negali būti ankstesnis už atidarymo datą');
    const uzduotis = await this.db.getRepository(Uzduotis).save({ ...duomenys, fk_uzsiemimas: id });
    await this.pazanga.perskaiciuotiKursui(fk_kursas);
    return { id_uzduotis: uzduotis.id_uzduotis, pranesimas: 'Užduotis sėkmingai sukurta' };
  }

  // Užduoties langas (studentui – kartu su jo sprendimu)
  @Get('uzduotys/:id')
  @Role('Studentas')
  async gauti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, id);

    let manoSprendimas = null;
    const { studentoVaizdas } = await tikrintiPrieiga(this.db, fk_kursas, as);
    if (studentoVaizdas) {
      const s = await this.db.getRepository(Sprendimas).findOne({ where: { fk_uzduotis: id, fk_studentas: as.id }, relations: ['sprendimoBusena'] });
      if (s) manoSprendimas = { ...s, busena: s.sprendimoBusena.name, failas: s.failas ? pradinisPavadinimas(s.failas) : null };
    }
    const sprendimuSkaicius = await this.db.getRepository(Sprendimas).countBy({ fk_uzduotis: id });
    const { uzsiemimas, ...duomenys } = uzduotis;
    return { ...duomenys, fk_kursas, uzsiemimas: uzsiemimas.pavadinimas, manoSprendimas, sprendimuSkaicius };
  }

  // PA „Redaguoti užduotį“. Pakeitus terminą perskaičiuojamos neįvertintų sprendimų būsenos.
  @Put('uzduotys/:id')
  @Role('Dėstytojas')
  async redaguoti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    const duomenys = tikrinti(uzduotiesSchema, body);
    if (duomenys.uzdarymo_data < duomenys.atidarymo_data) throw new BadRequestException('Terminas negali būti ankstesnis už atidarymo datą');

    const terminasPasikeite = uzduotis.uzdarymo_data !== duomenys.uzdarymo_data;
    await this.db.getRepository(Uzduotis).update({ id_uzduotis: id }, duomenys);

    if (terminasPasikeite) {
      const sprendimai = await this.db.getRepository(Sprendimas).findBy({ fk_uzduotis: id, busena: Not(SPRENDIMO_BUSENA.IVERTINTA) });
      for (const s of sprendimai) {
        s.busena = sprendimoBusena(s.pateikimo_data, duomenys.uzdarymo_data);
        await this.db.getRepository(Sprendimas).save(s);
      }
    }
    return { pranesimas: 'Užduotis sėkmingai atnaujinta' };
  }

  // PA „Šalinti užduotį“ – tik jei nėra pateiktų sprendimų
  @Delete('uzduotys/:id')
  @Role('Dėstytojas')
  async salinti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { fk_kursas } = await rastiUzduoti(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    const sprendimuSkaicius = await this.db.getRepository(Sprendimas).countBy({ fk_uzduotis: id });
    if (sprendimuSkaicius > 0) throw new ConflictException(`Užduoties šalinti negalima – pateikta sprendimų: ${sprendimuSkaicius}`);
    await this.db.getRepository(Uzduotis).delete({ id_uzduotis: id });
    await this.pazanga.perskaiciuotiKursui(fk_kursas);
    return { pranesimas: 'Užduotis pašalinta' };
  }

  // PA „Pateikti užduotį“ – failas ir (ar) tekstas. Neįvertintą sprendimą galima pateikti iš naujo.
  @Post('uzduotys/:id/sprendimai')
  @Role('Studentas')
  @UseInterceptors(FileInterceptor('failas', { limits: { fileSize: MAKSIMALUS_DYDIS } }))
  async pateikti(
    @Naudotojas() as: PrisijungesNaudotojas,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() failas: Express.Multer.File | undefined,
    @Body() body: { tekstas?: string },
  ) {
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, id);
    await tikrintiDalyvi(this.db, fk_kursas, as);
    if (siandien() < uzduotis.atidarymo_data) throw new BadRequestException(`Užduotis bus atidaryta ${uzduotis.atidarymo_data}`);

    const tekstas = String(body.tekstas ?? '').trim();
    if (!failas && !tekstas) throw new BadRequestException('Įkelkite failą arba įrašykite sprendimo tekstą');
    if (tekstas.length > 255) throw new BadRequestException('Sprendimo tekstas per ilgas (iki 255 simbolių) – įkelkite failą');

    const esamas = await this.db.getRepository(Sprendimas).findOneBy({ fk_uzduotis: id, fk_studentas: as.id });
    if (esamas?.busena === SPRENDIMO_BUSENA.IVERTINTA) throw new ConflictException('Sprendimas jau įvertintas – pakeisti jo negalima');

    const dabar = new Date();
    const sprendimas = esamas ?? new Sprendimas();
    sprendimas.fk_uzduotis = id;
    sprendimas.fk_studentas = as.id;
    sprendimas.pateikimo_data = dabar;
    sprendimas.tekstas = tekstas || null;
    sprendimas.failas = failas ? issaugotiFaila(failas, SPRENDIMO_PLETINIAI) : esamas?.failas ?? null;
    sprendimas.busena = sprendimoBusena(dabar, uzduotis.uzdarymo_data);
    await this.db.getRepository(Sprendimas).save(sprendimas);

    // XP už pirmą pateikimą, baigtus užsiėmimus ir kasdienį mokymąsi skiria Pažangos valdiklis
    await this.pazanga.atnaujintiPazanga(as.id, fk_kursas, esamas ? 0 : XP.UZ_UZDUOTI);

    const veluoja = sprendimas.busena === SPRENDIMO_BUSENA.VELUOJAMA;
    return { pranesimas: veluoja ? 'Sprendimas pateiktas po termino (vėluojama)' : 'Sprendimas pateiktas' };
  }

  // PA „Įvertinti užduotį“ – pateiktų sprendimų sąrašas
  @Get('uzduotys/:id/sprendimai')
  @Role('Dėstytojas')
  async sprendimai(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, id);
    await tikrintiSavininka(this.db, fk_kursas, as);
    const sprendimai = await this.db.getRepository(Sprendimas).find({
      where: { fk_uzduotis: id }, relations: ['studentas', 'sprendimoBusena'], order: { pateikimo_data: 'ASC' },
    });
    return {
      uzduotis: { id_uzduotis: uzduotis.id_uzduotis, pavadinimas: uzduotis.pavadinimas, uzdarymo_data: uzduotis.uzdarymo_data, maksimalus_ivertinimas: uzduotis.maksimalus_ivertinimas, fk_kursas },
      sprendimai: sprendimai.map((s) => ({
        id_sprendimas: s.id_sprendimas,
        studentas: `${s.studentas.vardas} ${s.studentas.pavarde}`,
        pateikimo_data: s.pateikimo_data,
        busena: s.sprendimoBusena.name,
        ivertinimas: s.ivertinimas,
        failas: s.failas ? pradinisPavadinimas(s.failas) : null,
      })),
    };
  }

  // Vieno sprendimo duomenys (Sprendimo vertinimo langas)
  @Get('sprendimai/:id')
  @Role('Dėstytojas')
  async sprendimas(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const s = await this.db.getRepository(Sprendimas).findOne({ where: { id_sprendimas: id }, relations: ['studentas', 'sprendimoBusena'] });
    if (!s) throw new NotFoundException('Sprendimas nerastas');
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, s.fk_uzduotis);
    await tikrintiSavininka(this.db, fk_kursas, as);
    return {
      id_sprendimas: s.id_sprendimas,
      studentas: `${s.studentas.vardas} ${s.studentas.pavarde}`,
      pateikimo_data: s.pateikimo_data,
      busena: s.sprendimoBusena.name,
      tekstas: s.tekstas,
      failas: s.failas ? pradinisPavadinimas(s.failas) : null,
      ivertinimas: s.ivertinimas,
      komentaras: s.komentaras,
      vertino_di: s.vertino_di,
      uzduotis: { id_uzduotis: uzduotis.id_uzduotis, pavadinimas: uzduotis.pavadinimas, aprasymas: uzduotis.aprasymas, maksimalus_ivertinimas: uzduotis.maksimalus_ivertinimas, fk_kursas },
    };
  }

  // Sprendimo failo atsisiuntimas (dėstytojui arba pačiam studentui)
  @Get('sprendimai/:id/failas')
  @Role('Studentas')
  async failas(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const s = await this.db.getRepository(Sprendimas).findOneBy({ id_sprendimas: id });
    if (!s?.failas) throw new NotFoundException('Failas nerastas');
    // Failą gali atsisiųsti sprendimo autorius arba kurso dėstytojas
    if (s.fk_studentas !== as.id) await tikrintiSavininka(this.db, (await rastiUzduoti(this.db, s.fk_uzduotis)).fk_kursas, as);
    res.download(join(FAILU_APLANKAS, s.failas), pradinisPavadinimas(s.failas));
  }

  // PA „Įvertinti užduotį“ – įvertinimo išsaugojimas
  @Post('sprendimai/:id/ivertinimas')
  @Role('Dėstytojas')
  async ivertinti(@Naudotojas() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number, @Body() body: unknown) {
    const s = await this.db.getRepository(Sprendimas).findOneBy({ id_sprendimas: id });
    if (!s) throw new NotFoundException('Sprendimas nerastas');
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, s.fk_uzduotis);
    await tikrintiSavininka(this.db, fk_kursas, as);

    const duomenys = tikrinti(vertinimoSchema, body);
    if (duomenys.ivertinimas > uzduotis.maksimalus_ivertinimas) {
      throw new BadRequestException(`Balas turi būti nuo 0 iki ${uzduotis.maksimalus_ivertinimas}`);
    }
    s.ivertinimas = duomenys.ivertinimas;
    s.komentaras = duomenys.komentaras || null;
    s.vertino_di = duomenys.vertino_di;
    s.busena = SPRENDIMO_BUSENA.IVERTINTA;
    await this.db.getRepository(Sprendimas).save(s);

    const studentas = await this.db.getRepository(Studentas).findOneByOrFail({ id_naudotojas: s.fk_studentas });
    await this.elPastas.siusti(
      studentas.elektroninis_pastas, 'Užduotis įvertinta',
      `Jūsų sprendimas užduočiai „${uzduotis.pavadinimas}“ įvertintas: ${s.ivertinimas} / ${uzduotis.maksimalus_ivertinimas}.`,
    );
    return { pranesimas: 'Sprendimas sėkmingai įvertintas' };
  }
}
