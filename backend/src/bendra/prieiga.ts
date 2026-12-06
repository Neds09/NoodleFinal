// Prieigos prie kurso tikrinimas. Naudoja Kursų, Užsiėmimų, Testų ir Užduočių valdikliai.
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import { Dalyvis, Kursas, KURSO_BUSENA, REGISTRACIJOS_BUSENA, Testas, Uzduotis, Uzsiemimas } from '../modeliai';
import { PrisijungesNaudotojas, turiTeises } from './teises';

// Archyvuoti kursai (pašalinto dėstytojo) niekam nerodomi – jų pavadinimas naudojamas tik tikrinant sertifikatą
export const NEARCHYVUOTAS = Not(KURSO_BUSENA.ARCHYVUOTAS);

export async function rastiKursa(db: DataSource, id_kursas: number): Promise<Kursas> {
  const kursas = await db.getRepository(Kursas).findOneBy({ id_kursas, busena: NEARCHYVUOTAS });
  if (!kursas) throw new NotFoundException('Kursas nerastas');
  return kursas;
}

// Leidžia tęsti tik kurso savininkui (dėstytojui, kuris sukūrė kursą)
export async function tikrintiSavininka(db: DataSource, id_kursas: number, as: PrisijungesNaudotojas): Promise<Kursas> {
  const kursas = await rastiKursa(db, id_kursas);
  if (!turiTeises(as, 'Dėstytojas') || kursas.fk_destytojas !== as.id) {
    throw new ForbiddenException('Šį veiksmą gali atlikti tik kurso dėstytojas');
  }
  return kursas;
}

// Leidžia tęsti tik į kursą užsiregistravusiam naudotojui (studentui arba aukštesnės rolės naudotojui,
// kuris užsiregistravo kaip studentas)
export async function tikrintiDalyvi(db: DataSource, fk_kursas: number, as: PrisijungesNaudotojas): Promise<Dalyvis> {
  await rastiKursa(db, fk_kursas);
  const dalyvis = await db.getRepository(Dalyvis).findOneBy({ fk_kursas, fk_studentas: as.id });
  if (!dalyvis || dalyvis.busena === REGISTRACIJOS_BUSENA.NUTRAUKTA) {
    throw new ForbiddenException('Pirmiausia užsiregistruokite į kursą');
  }
  return dalyvis;
}

// Kurso turinį gali matyti savininkas, administratorius ir užsiregistravęs studentas
export async function tikrintiPrieiga(db: DataSource, fk_kursas: number, as: PrisijungesNaudotojas | undefined) {
  if (!as) throw new ForbiddenException('Reikia prisijungti');
  const kursas = await rastiKursa(db, fk_kursas);
  const savininkas = turiTeises(as, 'Dėstytojas') && kursas.fk_destytojas === as.id;
  if (savininkas) return { kursas, savininkas, studentoVaizdas: false };
  if (as.role === 'Administratorius') {
    // Administratorius mato kursą kaip studentas tik tada, kai pats į jį užsiregistravo
    const dalyvis = await db.getRepository(Dalyvis).findOneBy({ fk_kursas, fk_studentas: as.id });
    return { kursas, savininkas, studentoVaizdas: !!dalyvis && dalyvis.busena !== REGISTRACIJOS_BUSENA.NUTRAUKTA };
  }
  await tikrintiDalyvi(db, fk_kursas, as);
  return { kursas, savininkas: false, studentoVaizdas: true };
}

export async function kursoIdPagalUzsiemima(db: DataSource, id_uzsiemimas: number): Promise<number> {
  const uzsiemimas = await db.getRepository(Uzsiemimas).findOneBy({ id_uzsiemimas });
  if (!uzsiemimas) throw new NotFoundException('Užsiėmimas nerastas');
  return uzsiemimas.fk_kursas;
}

export async function rastiTesta(db: DataSource, id_testas: number) {
  const testas = await db.getRepository(Testas).findOne({ where: { id_testas }, relations: ['uzsiemimas'] });
  if (!testas) throw new NotFoundException('Testas nerastas');
  return { testas, fk_kursas: testas.uzsiemimas.fk_kursas };
}

export async function rastiUzduoti(db: DataSource, id_uzduotis: number) {
  const uzduotis = await db.getRepository(Uzduotis).findOne({ where: { id_uzduotis }, relations: ['uzsiemimas'] });
  if (!uzduotis) throw new NotFoundException('Užduotis nerasta');
  return { uzduotis, fk_kursas: uzduotis.uzsiemimas.fk_kursas };
}
