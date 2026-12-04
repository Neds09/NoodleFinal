// Užduočių lentelės (Antanas Nojus Dauderis): Užduotis, Sprendimas
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Uzsiemimas } from './kursai';
import { Studentas } from './naudotojai';
import { SprendimoBusena } from './zinynai';

@Entity('uzduotis')
export class Uzduotis {
  @PrimaryGeneratedColumn() id_uzduotis: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  @Column({ type: 'varchar', length: 255 }) aprasymas: string;
  @Column({ type: 'date' }) atidarymo_data: string;
  @Column({ type: 'date' }) uzdarymo_data: string;
  @Column({ type: 'int' }) maksimalus_ivertinimas: number;

  @Column() fk_uzsiemimas: number;
  @ManyToOne(() => Uzsiemimas, (u) => u.uzduotys, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_uzsiemimas' })
  uzsiemimas: Uzsiemimas;
}

@Entity('sprendimas')
export class Sprendimas {
  @PrimaryGeneratedColumn() id_sprendimas: number;
  @Column({ type: 'timestamp' }) pateikimo_data: Date;
  @Column({ type: 'varchar', length: 255, nullable: true }) failas: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) tekstas: string | null;
  @Column({ type: 'double precision', nullable: true }) ivertinimas: number | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) komentaras: string | null;
  @Column({ type: 'boolean', default: false }) vertino_di: boolean;

  @Column() busena: number;
  @ManyToOne(() => SprendimoBusena)
  @JoinColumn({ name: 'busena' })
  sprendimoBusena: SprendimoBusena;

  @Column() fk_uzduotis: number;
  @ManyToOne(() => Uzduotis, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'fk_uzduotis' })
  uzduotis: Uzduotis;

  @Column() fk_studentas: number;
  @ManyToOne(() => Studentas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_studentas' })
  studentas: Studentas;
}
