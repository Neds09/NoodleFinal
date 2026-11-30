// Įkeltų failų (mokomosios medžiagos ir sprendimų) saugojimas serverio aplanke
import { BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { extname, join } from 'path';

export const FAILU_APLANKAS = process.env.UPLOAD_DIR || join(process.cwd(), 'ikelti-failai');
export const MAKSIMALUS_DYDIS = 10 * 1024 * 1024; // 10 MB

// Išsaugo failą ir grąžina jo pavadinimą serveryje (jis įrašomas į DB)
export function issaugotiFaila(failas: Express.Multer.File, leistiniPletiniai: string[]): string {
  // Naršyklė lietuviškas raides siunčia latin1 koduote – atkuriame UTF-8
  const pavadinimas = Buffer.from(failas.originalname, 'latin1').toString('utf8');
  const pletinys = extname(pavadinimas).toLowerCase();
  if (!leistiniPletiniai.includes(pletinys)) {
    throw new BadRequestException(`Netinkamas failo formatas. Leidžiami: ${leistiniPletiniai.join(', ')}`);
  }
  if (!existsSync(FAILU_APLANKAS)) mkdirSync(FAILU_APLANKAS, { recursive: true });

  const saugusPavadinimas = `${Date.now()}-${pavadinimas.replace(/[^\p{L}\p{N}._-]/gu, '_')}`;
  writeFileSync(join(FAILU_APLANKAS, saugusPavadinimas), failas.buffer);
  return saugusPavadinimas;
}

// Iš serverio pavadinimo „1712345-ivadas.pdf“ grąžina pradinį „ivadas.pdf“
export function pradinisPavadinimas(saugusPavadinimas: string): string {
  return saugusPavadinimas.replace(/^\d+-/, '');
}
