// El. pašto sąsaja – išorinė sistema „El. pašto serveris“.
// Jei nurodytas SMTP_HOST, laiškas siunčiamas per SMTP (pvz. Mailpit),
// kitu atveju laiško turinys išvedamas į serverio konsolę.
import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class ElPastoSasaja {
  private logger = new Logger('El. pašto sąsaja');

  async siusti(gavejas: string, tema: string, tekstas: string, priedai: { filename: string; content: Buffer }[] = []): Promise<void> {
    const priedaiTekstu = priedai.length ? `\n[priedai: ${priedai.map((p) => p.filename).join(', ')}]` : '';
    this.logger.log(`Laiškas → ${gavejas}: „${tema}“\n${tekstas}${priedaiTekstu}`);
    if (!process.env.SMTP_HOST) return;

    try {
      const siuntejas = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 1025),
      });
      await siuntejas.sendMail({ from: 'Noodle <noreply@noodle.lt>', to: gavejas, subject: tema, text: tekstas, attachments: priedai });
    } catch (klaida) {
      this.logger.warn(`Nepavyko išsiųsti laiško: ${(klaida as Error).message}`);
    }
  }
}
