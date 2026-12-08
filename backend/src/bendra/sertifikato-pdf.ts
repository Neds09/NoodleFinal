// Sertifikato PDF su QR kodu, vedančiu į viešą patikros puslapį (PA „Išduoti sertifikatą“)
import { join } from 'path';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';

const SRIFTAI = join(__dirname, '..', '..', 'assets');

export interface SertifikatoDuomenys {
  kodas: string;
  savininkas: string;
  kursas: string;
  data: string;
  pazymys: number;
}

// Viešo patikros puslapio adresas, į kurį veda QR kodas
export function patikrosNuoroda(kodas: string): string {
  const adresas = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT ?? 3000}`;
  return `${adresas}/#/sertifikatas?kodas=${encodeURIComponent(kodas)}`;
}

export async function sukurtiSertifikatoPdf(d: SertifikatoDuomenys): Promise<Buffer> {
  const qr = await QRCode.toBuffer(patikrosNuoroda(d.kodas), { width: 300, margin: 1 });
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 50 });
  const dalys: Buffer[] = [];
  doc.on('data', (dalis: Buffer) => dalys.push(dalis));
  const pabaiga = new Promise<Buffer>((resolve) => doc.on('end', () => resolve(Buffer.concat(dalys))));

  // DejaVu šriftai – kad būtų lietuviškos raidės
  doc.registerFont('Tekstas', join(SRIFTAI, 'DejaVuSans.ttf'));
  doc.registerFont('Pusjuodis', join(SRIFTAI, 'DejaVuSans-Bold.ttf'));

  const plotis = doc.page.width;
  doc.rect(25, 25, plotis - 50, doc.page.height - 50).lineWidth(3).stroke('#3b5bdb');
  doc.font('Pusjuodis').fontSize(34).fillColor('#1f2937').text('SERTIFIKATAS', 0, 90, { align: 'center', width: plotis });
  doc.font('Tekstas').fontSize(14).fillColor('#4b5563').text('Mokymosi kursų sistema „Noodle“ patvirtina, kad', 0, 150, { align: 'center', width: plotis });
  doc.font('Pusjuodis').fontSize(28).fillColor('#111827').text(d.savininkas, 0, 185, { align: 'center', width: plotis });
  doc.font('Tekstas').fontSize(14).fillColor('#4b5563').text('sėkmingai baigė kursą', 0, 235, { align: 'center', width: plotis });
  doc.font('Pusjuodis').fontSize(22).fillColor('#3b5bdb').text(`„${d.kursas}“`, 60, 265, { align: 'center', width: plotis - 120 });
  doc.font('Tekstas').fontSize(13).fillColor('#111827')
    .text(`Galutinis pažymys: ${d.pazymys}`, 80, 400)
    .text(`Išdavimo data: ${d.data}`, 80, 422)
    .text(`Unikalus kodas: ${d.kodas}`, 80, 444);
  doc.image(qr, plotis - 230, 360, { width: 140 });
  doc.fontSize(9).fillColor('#6b7280').text('Patikrinkite sertifikatą nuskenavę QR kodą', plotis - 255, 505, { width: 190, align: 'center' });

  doc.end();
  return pabaiga;
}
