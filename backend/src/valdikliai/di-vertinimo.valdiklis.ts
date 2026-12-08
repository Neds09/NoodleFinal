// DI vertinimo valdiklis (Titas Balčaitis)
// Kreipiasi į DI sąsają. Naudojamas PA „Spręsti testą“ (atvirieji atsakymai)
// ir PA „Įvertinti užduotį“ (siūlomas sprendimo balas ir detalus komentaras).
import { BadRequestException, Body, Controller, Injectable, Param, ParseIntPipe, Post, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { rastiUzduoti, tikrintiSavininka } from '../bendra/prieiga';
import { Naudotojas, PrisijungesNaudotojas, Role } from '../bendra/teises';
import { Klausimas, Sprendimas } from '../modeliai';
import { DiNepasiekiamas, DiSasaja, DiVertinimas } from '../sasajos/di.sasaja';

@Injectable()
@Controller('di')
export class DiVertinimoValdiklis {
  constructor(private db: DataSource, private di: DiSasaja) {}

  // Atvirojo testo klausimo vertinimas per DI sąsają.
  // Grąžina null, jei DI nepasiekiamas – tada klausimas paliekamas rankiniam dėstytojo vertinimui (2.5 pav.).
  async vertintiTestoAtsakyma(klausimas: Klausimas, atsakymas: string): Promise<DiVertinimas | null> {
    if (!atsakymas.trim()) return { balas: 0, komentaras: 'Atsakymas nepateiktas' };
    try {
      return await this.di.ivertinti(klausimas.tekstas, klausimas.teisingas_atsakymas ?? '', atsakymas, klausimas.maksimalus_ivertinimas);
    } catch (klaida) {
      if (klaida instanceof DiNepasiekiamas) return null;
      throw klaida;
    }
  }

  // PA „Įvertinti užduotį“ – DI siūlo balą ir komentarą, dėstytojas jį patvirtina ar pakeičia
  @Post('sprendimai/:id')
  @Role('Dėstytojas')
  async pasiulytiIvertinima(
    @Naudotojas() as: PrisijungesNaudotojas,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { kriterijai?: string },
  ) {
    const sprendimas = await this.db.getRepository(Sprendimas).findOneByOrFail({ id_sprendimas: id });
    const { uzduotis, fk_kursas } = await rastiUzduoti(this.db, sprendimas.fk_uzduotis);
    await tikrintiSavininka(this.db, fk_kursas, as);

    // DI vertina tik sprendimą, pateiktą vien tekstu. Jei pateiktas failas (vien failas arba failas ir tekstas) –
    // sprendimas vertinamas rankiniu būdu.
    if (sprendimas.failas) throw new BadRequestException('Sprendimą su failu DI vertinti negali – vertinkite rankiniu būdu');
    const tekstas = sprendimas.tekstas ?? '';
    if (!tekstas.trim()) throw new BadRequestException('Sprendime nėra teksto, kurį galėtų vertinti DI – vertinkite rankiniu būdu');

    try {
      // Dėstytojo nurodyti vertinimo kriterijai (parametrai) perduodami DI kartu su sprendimu
      const kriterijai = String(body?.kriterijai ?? '').slice(0, 1000);
      return await this.di.ivertinti(`${uzduotis.pavadinimas}. ${uzduotis.aprasymas}`, kriterijai, tekstas, uzduotis.maksimalus_ivertinimas);
    } catch (klaida) {
      if (klaida instanceof DiNepasiekiamas) throw new ServiceUnavailableException('DI nepasiekiamas – vertinkite rankiniu būdu');
      throw klaida;
    }
  }
}
