// Autentifikacijos valdiklis (Bendras)
// PA: Prisijungti, Registruotis, Atsijungti
import { BadRequestException, Body, Controller, Get, Post, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DataSource, In } from 'typeorm';
import { z } from 'zod';
import { patikrintiKoda, sukurtiKoda } from '../bendra/kodai';
import { siandien, tikrinti } from '../bendra/pagalba';
import { Naudotojas as NaudotojasDekoratorius, panaikintiSesija, PrisijungesNaudotojas, Role, RoleTipas } from '../bendra/teises';
import { Administratorius, Dalyvis, Destytojas, Kategorija, Naudotojas, Studentas } from '../modeliai';
import { ElPastoSasaja } from '../sasajos/el-pasto.sasaja';

const registracijosSchema = z.object({
  vardas: z.string().trim().min(2, 'vardas per trumpas'),
  pavarde: z.string().trim().min(2, 'pavardė per trumpa'),
  elektroninis_pastas: z.string().trim().toLowerCase().email('neteisingas el. pašto adresas'),
  slaptazodis: z.string().min(8, 'slaptažodis turi būti bent 8 simbolių'),
  telefono_numeris: z.string().trim().optional(),
  pomegiai: z.array(z.number().int()).default([]),
});

const prisijungimoSchema = z.object({
  elektroninis_pastas: z.string().trim().toLowerCase().email('neteisingas el. pašto adresas'),
  slaptazodis: z.string().min(1, 'įveskite slaptažodį'),
});

// Paskyra yra neaktyvi, kol turi tik bendrą Naudotojo įrašą be rolės (Studento, Dėstytojo ar
// Administratoriaus) įrašo. Įvedus el. paštu gautą kodą sukuriamas Studento įrašas – paskyra aktyvuojama.
@Controller('auth')
export class AutentifikacijosValdiklis {
  constructor(private db: DataSource, private jwt: JwtService, private elPastas: ElPastoSasaja) {}

  // PA „Registruotis“ – 1 žingsnis: patikrinami duomenys, sukuriama neaktyvi paskyra ir išsiunčiamas kodas
  @Post('registracija')
  async registruotis(@Body() body: unknown) {
    const duomenys = tikrinti(registracijosSchema, body);

    let naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ elektroninis_pastas: duomenys.elektroninis_pastas });
    if (naudotojas && (await this.turiRole(naudotojas.id_naudotojas))) {
      throw new BadRequestException('Naudotojas su tokiu el. paštu jau užregistruotas');
    }
    // Neaktyvi paskyra sukuriama (arba, jei registruojamasi pakartotinai, atnaujinama)
    naudotojas = await this.db.getRepository(Naudotojas).save({
      ...(naudotojas ?? {}),
      vardas: duomenys.vardas,
      pavarde: duomenys.pavarde,
      elektroninis_pastas: duomenys.elektroninis_pastas,
      slaptazodis: await bcrypt.hash(duomenys.slaptazodis, 10),
      telefono_numeris: duomenys.telefono_numeris || null,
      registracijos_data: siandien(),
      nuotrauka: null,
    });

    await this.siustiKoda(naudotojas.elektroninis_pastas, duomenys.pomegiai);
    return { pranesimas: 'Paskyra sukurta, bet neaktyvi. Patvirtinimo kodas išsiųstas el. paštu' };
  }

  // Registracijos metu pasirinkti pomėgiai prisimenami, kad siunčiant kodą iš naujo jie neprarastų
  private registracijosPomegiai = new Map<string, number[]>();

  private async siustiKoda(pastas: string, pomegiai: number[]) {
    this.registracijosPomegiai.set(pastas, pomegiai);
    const kodas = sukurtiKoda('registracija:' + pastas, { pomegiai });
    await this.elPastas.siusti(pastas, 'Noodle registracijos kodas', `Jūsų patvirtinimo kodas: ${kodas}\nKodas galioja 15 minučių.`);
  }

  // Naujas kodas neaktyviai paskyrai (jei ankstesnis nebegalioja)
  @Post('registracija/naujas-kodas')
  async naujasKodas(@Body() body: { elektroninis_pastas?: string }) {
    const pastas = String(body.elektroninis_pastas ?? '').toLowerCase();
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ elektroninis_pastas: pastas });
    if (!naudotojas || (await this.turiRole(naudotojas.id_naudotojas))) throw new BadRequestException('Neaktyvi paskyra su tokiu el. paštu nerasta');
    await this.siustiKoda(pastas, this.registracijosPomegiai.get(pastas) ?? []);
    return { pranesimas: 'Naujas kodas išsiųstas' };
  }

  // PA „Registruotis“ – 2 žingsnis: patikrinamas kodas ir jo galiojimas, paskyra aktyvuojama
  @Post('registracija/kodas')
  async patvirtintiRegistracija(@Body() body: { elektroninis_pastas?: string; kodas?: string }) {
    const pastas = String(body.elektroninis_pastas ?? '').toLowerCase();
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ elektroninis_pastas: pastas });
    if (!naudotojas) throw new BadRequestException('Paskyra nerasta');
    if (await this.turiRole(naudotojas.id_naudotojas)) throw new BadRequestException('Paskyra jau aktyvuota');

    const duomenys = patikrintiKoda<{ pomegiai: number[] }>('registracija:' + pastas, String(body.kodas ?? ''));
    if (!duomenys) throw new BadRequestException('Neteisingas arba nebegaliojantis kodas');

    // Aktyvavimas: sukuriamas Studento įrašas su tuo pačiu id ir pomėgiais
    const { id_naudotojas, ...laukai } = naudotojas;
    const pomegiai = await this.db.getRepository(Kategorija).findBy({ id_kategorija: In(duomenys.pomegiai) });
    await this.db.getRepository(Studentas).save({ ...laukai, id_naudotojas, pazangos_taskai: 0, pomegiai });

    return this.sukurtiPrisijungima(id_naudotojas, 'Studentas', naudotojas.vardas);
  }

  // PA „Prisijungti“
  @Post('prisijungimas')
  async prisijungti(@Body() body: unknown) {
    const duomenys = tikrinti(prisijungimoSchema, body);
    const naudotojas = await this.db.getRepository(Naudotojas).findOneBy({ elektroninis_pastas: duomenys.elektroninis_pastas });
    if (!naudotojas || !(await bcrypt.compare(duomenys.slaptazodis, naudotojas.slaptazodis))) {
      throw new UnauthorizedException('Neteisingas el. paštas arba slaptažodis');
    }
    if (!(await this.turiRole(naudotojas.id_naudotojas))) {
      throw new UnauthorizedException('Paskyra neaktyvuota – įveskite el. paštu gautą patvirtinimo kodą');
    }
    // Prisijungimo laikas naudojamas rizikos vertinime (aktyvumas kursuose)
    await this.db.getRepository(Dalyvis).update({ fk_studentas: naudotojas.id_naudotojas }, { paskutinis_aktyvumas: new Date() });

    const role = await this.nustatytiRole(naudotojas.id_naudotojas);
    return this.sukurtiPrisijungima(naudotojas.id_naudotojas, role, naudotojas.vardas);
  }

  // Grąžina prisijungusio naudotojo duomenis (naudojama atnaujinus puslapį)
  @Get('as')
  @Role('Studentas')
  as(@NaudotojasDekoratorius() naudotojas: PrisijungesNaudotojas) {
    return { id: naudotojas.id, role: naudotojas.role, vardas: naudotojas.vardas };
  }

  // PA „Atsijungti“ – serveryje panaikinama naudotojo sesija (raktas daugiau nebegalioja)
  @Post('atsijungimas')
  @Role('Studentas')
  atsijungti(@NaudotojasDekoratorius() naudotojas: PrisijungesNaudotojas) {
    panaikintiSesija(naudotojas);
    return { pranesimas: 'Atsijungta' };
  }

  private async turiRole(id: number): Promise<boolean> {
    return (
      (await this.db.getRepository(Studentas).existsBy({ id_naudotojas: id })) ||
      (await this.db.getRepository(Destytojas).existsBy({ id_naudotojas: id })) ||
      (await this.db.getRepository(Administratorius).existsBy({ id_naudotojas: id }))
    );
  }

  // Rolė – aukščiausia rolė, kurios lentelėje yra naudotojo id
  async nustatytiRole(id: number): Promise<RoleTipas> {
    if (await this.db.getRepository(Administratorius).existsBy({ id_naudotojas: id })) return 'Administratorius';
    if (await this.db.getRepository(Destytojas).existsBy({ id_naudotojas: id })) return 'Dėstytojas';
    return 'Studentas';
  }

  private sukurtiPrisijungima(id: number, role: RoleTipas, vardas: string) {
    const naudotojas: PrisijungesNaudotojas = { id, role, vardas };
    return { raktas: this.jwt.sign({ ...naudotojas, jti: randomUUID() }), naudotojas };
  }
}
