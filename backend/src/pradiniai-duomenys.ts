// Pradiniai duomenys.
// 1) uzpildytiZinynus() – paleidžiant serverį užpildo žinynų lenteles (būsenos, tipai).
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { VISI_MODELIAI, ZINYNU_REIKSMES } from './modeliai';

export async function uzpildytiZinynus(db?: DataSource) {
  const saltinis = db ?? (await prisijungti(false));
  for (const zinynas of ZINYNU_REIKSMES) {
    for (let i = 0; i < zinynas.reiksmes.length; i++) {
      await saltinis.getRepository(zinynas.lentele).save({ [zinynas.id]: i + 1, name: zinynas.reiksmes[i] });
    }
  }
  if (!db) await saltinis.destroy();
}

async function prisijungti(sinchronizuoti: boolean) {
  const db = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'noodle',
    entities: VISI_MODELIAI,
    synchronize: sinchronizuoti,
  });
  return db.initialize();
}
