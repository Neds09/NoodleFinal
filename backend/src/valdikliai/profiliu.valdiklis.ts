// Kategorijų sąrašas kursų filtravimui ir kurso formai.
// Visas Profilių valdiklis (profiliai, nuotraukos, naudotojų sąrašas, šalinimas) pridedamas Naudotojų posistemės commit'e.
import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Kategorija } from '../modeliai';

@Controller()
export class ProfiliuValdiklis {
  constructor(private db: DataSource) {}

  @Get('kategorijos')
  kategorijos() {
    return this.db.getRepository(Kategorija).find({ order: { pavadinimas: 'ASC' } });
  }
}
