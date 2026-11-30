// Smulkios pagalbinės funkcijos, naudojamos keliuose valdikliuose
import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

// Patikrina gautus duomenis pagal Zod schemą. Klaidos atveju grąžina 400 su pranešimu.
export function tikrinti<S extends z.ZodTypeAny>(schema: S, duomenys: unknown): z.infer<S> {
  const rezultatas = schema.safeParse(duomenys);
  if (!rezultatas.success) {
    const klaida = rezultatas.error.issues[0];
    throw new BadRequestException(`${klaida.path.join('.')}: ${klaida.message}`);
  }
  return rezultatas.data;
}

// Šiandienos data formatu YYYY-MM-DD (DB „date“ tipui)
export function siandien(): string {
  return new Date().toISOString().slice(0, 10);
}

export { suapvalinti } from './skaiciavimai';
