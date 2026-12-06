// Kursų lentelės (Nedas Liutkus): Kategorija, Kursas, Užsiėmimas
import {
  Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn,
} from 'typeorm';
import { Administratorius, Destytojas } from './naudotojai';
import { KursoBusena, SudetingumoLygis } from './zinynai';
import { Testas } from './testai';
import { Uzduotis } from './uzduotys';

@Entity('kategorija')
export class Kategorija {
  @PrimaryGeneratedColumn() id_kategorija: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) aprasymas: string | null;
}

@Entity('kursas')
export class Kursas {
  @PrimaryGeneratedColumn() id_kursas: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  @Column({ type: 'varchar', length: 255 }) aprasymas: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) reikalavimai: string | null;

  @Column() sudetingumo_lygis: number;
  @ManyToOne(() => SudetingumoLygis)
  @JoinColumn({ name: 'sudetingumo_lygis' })
  sudetingumoLygis: SudetingumoLygis;

  @Column() busena: number;
  @ManyToOne(() => KursoBusena)
  @JoinColumn({ name: 'busena' })
  kursoBusena: KursoBusena;

  @Column() fk_destytojas: number;
  @ManyToOne(() => Destytojas, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'fk_destytojas' })
  destytojas: Destytojas;

  // Kursą patvirtinęs administratorius (kol kursas laukia patvirtinimo – tuščia)
  @Column({ type: 'int', nullable: true }) fk_administratorius: number | null;
  @ManyToOne(() => Administratorius, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'fk_administratorius' })
  administratorius: Administratorius | null;

  // Kurso kategorijos (lentelė „turi“ tarp Kurso ir Kategorijos)
  @ManyToMany(() => Kategorija)
  @JoinTable({
    name: 'kurso_kategorija',
    joinColumn: { name: 'fk_kursas', referencedColumnName: 'id_kursas' },
    inverseJoinColumn: { name: 'fk_kategorija', referencedColumnName: 'id_kategorija' },
  })
  kategorijos: Kategorija[];

  @OneToMany(() => Uzsiemimas, (u) => u.kursas)
  uzsiemimai: Uzsiemimas[];
}

@Entity('uzsiemimas')
export class Uzsiemimas {
  @PrimaryGeneratedColumn() id_uzsiemimas: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) mokomoji_medziaga: string | null;
  @Column({ type: 'int' }) eiles_numeris: number;

  @Column() fk_kursas: number;
  @ManyToOne(() => Kursas, (k) => k.uzsiemimai, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_kursas' })
  kursas: Kursas;

  @OneToMany(() => Testas, (t) => t.uzsiemimas)
  testai: Testas[];

  @OneToMany(() => Uzduotis, (u) => u.uzsiemimas)
  uzduotys: Uzduotis[];
}
