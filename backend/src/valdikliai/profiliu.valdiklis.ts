// Profilių valdiklis (Matas Adomaitis)
// PA: Peržiūrėti profilį, Redaguoti profilį, Šalinti profilį
// (taip pat administratorius patvirtina naudotoją dėstytoju)
import {
  BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, ParseIntPipe, Post, Put, Res,
  UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Response } from 'express';
import { join } from 'path';
import { DataSource, In, Not } from 'typeorm';
import { NEARCHYVUOTAS } from '../bendra/prieiga';
import { z } from 'zod';
import { FAILU_APLANKAS, issaugotiFaila } from '../bendra/failai';
import { patikrintiKoda, sukurtiKoda } from '../bendra/kodai';
import { tikrinti } from '../bendra/pagalba';
import { uztikrintiDestytoja } from '../bendra/roles';
import { Naudotojas as NaudotojasDekoratorius, panaikintiNaudotojoSesijas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import {
  Administratorius, Dalyvis, Destytojas, GautasApdovanojimas, Kategorija, Kursas, KURSO_BUSENA, Naudotojas,
  REGISTRACIJOS_BUSENA, Sertifikatas, Studentas,
} from '../modeliai';
import { ElPastoSasaja } from '../sasajos/el-pasto.sasaja';

const profilioSchema = z.object({
  vardas: z.string().trim().min(2, 'vardas per trumpas'),
  pavarde: z.string().trim().min(2, 'pavardė per trumpa'),
  elektroninis_pastas: z.string().trim().toLowerCase().email('neteisingas el. pašto adresas'),
  telefono_numeris: z.string().trim().optional(),
  naujas_slaptazodis: z.string().optional(),
  pomegiai: z.array(z.number().int()).optional(),
  pareigos: z.string().trim().optional(),
});
type ProfilioDuomenys = z.infer<typeof profilioSchema>;

const NUOTRAUKOS_PLETINIAI = ['.png', '.jpg', '.jpeg', '.webp'];

@Controller()
export class ProfiliuValdiklis {
  constructor(private db: DataSource, private elPastas: ElPastoSasaja) {}

  // Naudotojo rolė pagal rolių lenteles; be rolės įrašo paskyra neaktyvi
  private async role(id: number): Promise<string> {
    if (await this.db.getRepository(Administratorius).existsBy({ id_naudotojas: id })) return 'Administratorius';
    if (await this.db.getRepository(Destytojas).existsBy({ id_naudotojas: id })) return 'Dėstytojas';
    if (await this.db.getRepository(Studentas).existsBy({ id_naudotojas: id })) return 'Studentas';
    return 'Neaktyvi paskyra';
  }

  // PA „Peržiūrėti profilį“ – savo arba kito naudotojo profilis.
  // Peržiūrint kito naudotojo profilį el. paštas, telefono numeris ir sertifikatų kodai paslepiami.
  @Get('naudotojai/:id/profilis')
  @Role('Studentas')
  async perziureti(@NaudotojasDekoratorius() as: PrisijungesNaudotojas, @Param('id', ParseIntPipe) id: number) {
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ id_naudotojas: id });
    if (!naudotojas) throw new NotFoundException('Profilis nerastas arba pašalintas');
    const role = await this.role(id);
    if (role === 'Neaktyvi paskyra') throw new NotFoundException('Profilis nerastas arba pašalintas');

    const savas = id === as.id;
    const profilis: Record<string, unknown> = {
      id_naudotojas: id,
      vardas: naudotojas.vardas,
      pavarde: naudotojas.pavarde,
      registracijos_data: naudotojas.registracijos_data,
      turiNuotrauka: !!naudotojas.nuotrauka,
      role,
      savas,
      elektroninis_pastas: savas ? naudotojas.elektroninis_pastas : null,
      telefono_numeris: savas ? naudotojas.telefono_numeris : null,
    };

    const destytojas = await this.db.getRepository(Destytojas).findOneBy({ id_naudotojas: id });
    if (destytojas) {
      profilis.pareigos = destytojas.pareigos;
      profilis.kursai = (await this.db.getRepository(Kursas).find({ where: { fk_destytojas: id, busena: KURSO_BUSENA.PASKELBTAS }, order: { pavadinimas: 'ASC' } }))
        .map((k) => ({ id_kursas: k.id_kursas, pavadinimas: k.pavadinimas }));
    }
    const studentas = await this.db.getRepository(Studentas).findOne({ where: { id_naudotojas: id }, relations: ['pomegiai'] });
    if (studentas) {
      profilis.pazangos_taskai = studentas.pazangos_taskai;
      profilis.pomegiai = studentas.pomegiai;
      profilis.apdovanojimai = await this.db.getRepository(GautasApdovanojimas).find({ where: { fk_studentas: id, apdovanojimas: { kursas: { busena: NEARCHYVUOTAS } } }, relations: ['apdovanojimas'], order: { suteikimo_data: 'DESC' } });
      const sertifikatai = await this.db.getRepository(Sertifikatas).find({ where: { fk_studentas: id, kursas: { busena: NEARCHYVUOTAS } }, relations: ['kursas'] });
      // Kito naudotojo sertifikato unikalus kodas nerodomas (kodu galima patikrinti sertifikatą)
      profilis.sertifikatai = savas ? sertifikatai : sertifikatai.map((s) => ({ id_sertifikatas: s.id_sertifikatas, kursas: { pavadinimas: s.kursas.pavadinimas } }));
    }
    return profilis;
  }

  // Profilio nuotrauka (rodoma ir kitiems naudotojams)
  @Get('naudotojai/:id/nuotrauka')
  async nuotrauka(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ id_naudotojas: id });
    if (!naudotojas?.nuotrauka) throw new NotFoundException('Nuotraukos nėra');
    res.sendFile(join(FAILU_APLANKAS, naudotojas.nuotrauka));
  }

  // Duomenys profilio redagavimo formai
  @Get('profilis')
  @Role('Studentas')
  async savoDuomenys(@NaudotojasDekoratorius() as: PrisijungesNaudotojas) {
    const n = await this.db.getRepository(Naudotojas).findOneBy({ id_naudotojas: as.id });
    if (!n) throw new NotFoundException('Profilis nerastas arba pašalintas');
    const studentas = await this.db.getRepository(Studentas).findOne({ where: { id_naudotojas: as.id }, relations: ['pomegiai'] });
    const destytojas = await this.db.getRepository(Destytojas).findOneBy({ id_naudotojas: as.id });
    return {
      id_naudotojas: n.id_naudotojas, vardas: n.vardas, pavarde: n.pavarde, elektroninis_pastas: n.elektroninis_pastas,
      telefono_numeris: n.telefono_numeris, turiNuotrauka: !!n.nuotrauka, role: as.role,
      yraStudentas: !!studentas, pomegiai: studentas?.pomegiai ?? [], yraDestytojas: !!destytojas, pareigos: destytojas?.pareigos ?? null,
    };
  }

  // PA „Redaguoti profilį“. Pakeitus el. paštą, pirmiausia reikia patvirtinti kodą.
  @Put('profilis')
  @Role('Studentas')
  async redaguoti(@NaudotojasDekoratorius() as: PrisijungesNaudotojas, @Body() body: unknown) {
    const duomenys = tikrinti(profilioSchema, body);
    if (duomenys.naujas_slaptazodis && duomenys.naujas_slaptazodis.length < 8) {
      throw new BadRequestException('Naujas slaptažodis turi būti bent 8 simbolių');
    }

    const dabartinis = await this.db.getRepository(Naudotojas).findOneByOrFail({ id_naudotojas: as.id });
    if (duomenys.elektroninis_pastas !== dabartinis.elektroninis_pastas) {
      const uzimtas = await this.db.getRepository(Naudotojas).findOneBy({ elektroninis_pastas: duomenys.elektroninis_pastas });
      if (uzimtas) throw new BadRequestException('Šis el. paštas jau naudojamas');

      const kodas = sukurtiKoda('profilis:' + as.id, duomenys);
      await this.elPastas.siusti(duomenys.elektroninis_pastas, 'Noodle el. pašto keitimas', `Patvirtinimo kodas: ${kodas}`);
      return { reikiaKodo: true, pranesimas: 'Į naują el. paštą išsiųstas patvirtinimo kodas' };
    }

    await this.issaugoti(as.id, duomenys);
    return { reikiaKodo: false, pranesimas: 'Profilis atnaujintas' };
  }

  // PA „Redaguoti profilį“ – el. pašto keitimo patvirtinimas kodu
  @Post('profilis/kodas')
  @Role('Studentas')
  async patvirtintiKoda(@NaudotojasDekoratorius() as: PrisijungesNaudotojas, @Body() body: { kodas?: string }) {
    const duomenys = patikrintiKoda<ProfilioDuomenys>('profilis:' + as.id, String(body.kodas ?? ''));
    if (!duomenys) throw new BadRequestException('Neteisingas arba nebegaliojantis kodas');
    await this.issaugoti(as.id, duomenys);
    return { pranesimas: 'Profilis atnaujintas' };
  }

  // PA „Redaguoti profilį“ – nuotraukos keitimas
  @Post('profilis/nuotrauka')
  @Role('Studentas')
  @UseInterceptors(FileInterceptor('failas', { limits: { fileSize: 2 * 1024 * 1024 } }))
  async keistiNuotrauka(@NaudotojasDekoratorius() as: PrisijungesNaudotojas, @UploadedFile() failas: Express.Multer.File | undefined) {
    if (!failas) throw new BadRequestException('Pasirinkite nuotrauką');
    const pavadinimas = issaugotiFaila(failas, NUOTRAUKOS_PLETINIAI);
    await this.atnaujintiVisur(as.id, { nuotrauka: pavadinimas });
    return { pranesimas: 'Nuotrauka atnaujinta' };
  }

  // Bendri laukai įrašomi į Naudotojo lentelę ir į visas naudotojo rolių lenteles
  private async atnaujintiVisur(id: number, laukai: Partial<Naudotojas>) {
    await this.db.transaction(async (tx) => {
      await tx.getRepository(Naudotojas).update({ id_naudotojas: id }, laukai);
      await tx.getRepository(Studentas).update({ id_naudotojas: id }, laukai);
      await tx.getRepository(Destytojas).update({ id_naudotojas: id }, laukai);
      await tx.getRepository(Administratorius).update({ id_naudotojas: id }, laukai);
    });
  }

  private async issaugoti(id: number, duomenys: ProfilioDuomenys) {
    const laukai: Partial<Naudotojas> = {
      vardas: duomenys.vardas,
      pavarde: duomenys.pavarde,
      elektroninis_pastas: duomenys.elektroninis_pastas,
      telefono_numeris: duomenys.telefono_numeris || null,
    };
    if (duomenys.naujas_slaptazodis) laukai.slaptazodis = await bcrypt.hash(duomenys.naujas_slaptazodis, 10);
    await this.atnaujintiVisur(id, laukai);

    const studentas = await this.db.getRepository(Studentas).findOne({ where: { id_naudotojas: id }, relations: ['pomegiai'] });
    if (studentas && duomenys.pomegiai) {
      studentas.pomegiai = await this.db.getRepository(Kategorija).findBy({ id_kategorija: In(duomenys.pomegiai) });
      await this.db.getRepository(Studentas).save(studentas);
    }
    if (duomenys.pareigos !== undefined) {
      await this.db.getRepository(Destytojas).update({ id_naudotojas: id }, { pareigos: duomenys.pareigos || null });
    }
  }

  // Naudotojų sąrašas administratoriui (PA „Šalinti profilį“)
  @Get('naudotojai')
  @Role('Administratorius')
  async sarasas() {
    const naudotojai = await this.db.getRepository(Naudotojas).find({ order: { id_naudotojas: 'ASC' } });
    const rezultatas = [];
    for (const n of naudotojai) {
      rezultatas.push({
        id_naudotojas: n.id_naudotojas, vardas: n.vardas, pavarde: n.pavarde, elektroninis_pastas: n.elektroninis_pastas,
        registracijos_data: n.registracijos_data, role: await this.role(n.id_naudotojas),
        aktyviuKursu: await this.db.getRepository(Kursas).countBy({ fk_destytojas: n.id_naudotojas, busena: Not(KURSO_BUSENA.ARCHYVUOTAS) }),
      });
    }
    return rezultatas;
  }

  // PA „Šalinti profilį“: dėstytojo aktyvūs kursai archyvuojami, paskyra pašalinama, duomenys nuasmeninami,
  // naudotojui išsiunčiamas pranešimas
  @Delete('naudotojai/:id')
  @Role('Administratorius')
  async salinti(@Param('id', ParseIntPipe) id: number) {
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ id_naudotojas: id });
    if (!naudotojas) throw new NotFoundException('Naudotojas nerastas');
    if (await this.db.getRepository(Administratorius).existsBy({ id_naudotojas: id })) {
      throw new BadRequestException('Administratoriaus paskyros šalinti negalima');
    }
    const pastas = naudotojas.elektroninis_pastas;

    let archyvuota = 0;
    await this.db.transaction(async (tx) => {
      // [naudotojas yra dėstytojas su aktyviais kursais] – kursai archyvuojami
      const kursai = await tx.getRepository(Kursas).findBy({ fk_destytojas: id, busena: Not(KURSO_BUSENA.ARCHYVUOTAS) });
      for (const k of kursai) await tx.getRepository(Kursas).update({ id_kursas: k.id_kursas }, { busena: KURSO_BUSENA.ARCHYVUOTAS });
      archyvuota = kursai.length;

      // Rolių įrašai lieka (į juos rodo kursai, bandymai, sprendimai), bet nuasmeninami
      const nuasmeninti = {
        vardas: 'Pašalintas', pavarde: 'naudotojas', elektroninis_pastas: `pasalintas-${id}-${randomUUID().slice(0, 8)}@noodle.local`,
        slaptazodis: randomUUID(), telefono_numeris: null, nuotrauka: null,
      };
      await tx.getRepository(Studentas).update({ id_naudotojas: id }, nuasmeninti);
      await tx.getRepository(Destytojas).update({ id_naudotojas: id }, { ...nuasmeninti, pareigos: null });
      await tx.getRepository(Dalyvis).update({ fk_studentas: id, busena: REGISTRACIJOS_BUSENA.AKTYVI }, { busena: REGISTRACIJOS_BUSENA.NUTRAUKTA });
      // Paskyra pašalinama – prisijungti nebegalima
      await tx.getRepository(Naudotojas).delete({ id_naudotojas: id });
    });
    panaikintiNaudotojoSesijas(id);

    await this.elPastas.siusti(pastas, 'Noodle paskyra pašalinta',
      `Sveiki, ${naudotojas.vardas},\n\njūsų Noodle paskyra pašalinta, o asmens duomenys nuasmeninti.` +
      (archyvuota ? ` Jūsų kursai (${archyvuota}) archyvuoti.` : ''));
    return { pranesimas: archyvuota ? `Naudotojas pašalintas, archyvuota kursų: ${archyvuota}` : 'Naudotojas pašalintas' };
  }

  // Administratorius patvirtina naudotoją dėstytoju (sukuriamas Dėstytojo įrašas)
  @Post('naudotojai/:id/destytojas')
  @Role('Administratorius')
  async patvirtintiDestytoja(@Param('id', ParseIntPipe) id: number) {
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ id_naudotojas: id });
    if (!naudotojas) throw new NotFoundException('Naudotojas nerastas');
    if (await this.role(id) !== 'Studentas') throw new BadRequestException('Dėstytoju galima patvirtinti tik aktyvų studentą');
    await uztikrintiDestytoja(this.db, id);
    await this.elPastas.siusti(naudotojas.elektroninis_pastas, 'Noodle: patvirtinta dėstytojo rolė',
      'Administratorius patvirtino jus dėstytoju. Prisijungę galėsite kurti kursus.');
    return { pranesimas: `${naudotojas.vardas} ${naudotojas.pavarde} patvirtintas dėstytoju` };
  }

  // Kategorijų sąrašas (pomėgių pasirinkimui, kursų filtravimui)
  @Get('kategorijos')
  kategorijos() {
    return this.db.getRepository(Kategorija).find({ order: { pavadinimas: 'ASC' } });
  }
}
