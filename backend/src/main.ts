// Serverio paleidimas
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';

// Nustatymai iš .env failo (jei jis yra)
if (existsSync('.env')) process.loadEnvFile('.env');

async function paleisti() {
  const { AppModule } = await import('./app.module');
  const { uzpildytiZinynus } = await import('./pradiniai-duomenys');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors();
  await uzpildytiZinynus(app.get(DataSource));

  // Jei naudotojo sąsaja sukompiliuota (frontend/dist) – ją pateikia tas pats serveris
  const sasajosAplankas = process.env.FRONTEND_DIR ?? join(__dirname, '..', '..', 'frontend', 'dist');
  if (existsSync(sasajosAplankas)) app.useStaticAssets(sasajosAplankas);

  const prievadas = Number(process.env.PORT ?? 3000);
  await app.listen(prievadas);
  console.log(`Noodle serveris veikia: http://localhost:${prievadas}/api`);
}
paleisti();
