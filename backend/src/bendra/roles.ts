// Rolių lentelių įrašai. Kadangi rolės hierarchinės, dėstytojas ar administratorius gali atlikti
// studento veiksmus (registruotis į kursą, spręsti testą). Tam reikalingas Studento lentelės įrašas
// su tuo pačiu id_naudotojas – jis sukuriamas pirmą kartą atliekant studento veiksmą.
import { DataSource } from 'typeorm';
import { Destytojas, Naudotojas, Studentas } from '../modeliai';

async function bendriLaukai(db: DataSource, id: number) {
  const n = await db.getRepository(Naudotojas).findOneByOrFail({ id_naudotojas: id });
  const { id_naudotojas, ...laukai } = n;
  return { ...laukai, id_naudotojas };
}

export async function uztikrintiStudenta(db: DataSource, id: number): Promise<void> {
  if (await db.getRepository(Studentas).existsBy({ id_naudotojas: id })) return;
  await db.getRepository(Studentas).save({ ...(await bendriLaukai(db, id)), pazangos_taskai: 0, pomegiai: [] });
}

export async function uztikrintiDestytoja(db: DataSource, id: number): Promise<void> {
  if (await db.getRepository(Destytojas).existsBy({ id_naudotojas: id })) return;
  await db.getRepository(Destytojas).save({ ...(await bendriLaukai(db, id)), pareigos: null });
}
