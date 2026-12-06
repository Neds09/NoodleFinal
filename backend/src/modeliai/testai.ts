// Testų lentelės (Titas Balčaitis): Testas, Klausimas, Atsakymo variantas,
// Testo bandymas, Atsakymas ir jungiamoji lentelė „pasirenka“
import {
  Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, PrimaryGeneratedColumn,
} from 'typeorm';
import { Uzsiemimas } from './kursai';
import { Studentas } from './naudotojai';
import { BandymoBusena, KlausimoTipas } from './zinynai';

@Entity('testas')
export class Testas {
  @PrimaryGeneratedColumn() id_testas: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) aprasymas: string | null;
  @Column({ type: 'date' }) atidarymo_data: string;
  @Column({ type: 'date' }) uzdarymo_data: string;
  @Column({ type: 'int' }) laiko_limitas: number; // minutėmis
  @Column({ type: 'int' }) bandymu_kiekis: number;
  // PA „Šalinti testą“: testas pažymimas pašalintu, o jo bandymai lieka archyve

  @Column() fk_uzsiemimas: number;
  @ManyToOne(() => Uzsiemimas, (u) => u.testai, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_uzsiemimas' })
  uzsiemimas: Uzsiemimas;

  @OneToMany(() => Klausimas, (k) => k.testas, { cascade: true })
  klausimai: Klausimas[];
}

@Entity('klausimas')
export class Klausimas {
  @PrimaryGeneratedColumn() id_klausimas: number;
  @Column({ type: 'varchar', length: 255 }) tekstas: string;
  // Atvirojo klausimo pavyzdinis atsakymas (pagal jį vertina DI)
  @Column({ type: 'varchar', length: 255, nullable: true }) teisingas_atsakymas: string | null;
  @Column({ type: 'int' }) maksimalus_ivertinimas: number;

  @Column() tipas: number;
  @ManyToOne(() => KlausimoTipas)
  @JoinColumn({ name: 'tipas' })
  klausimoTipas: KlausimoTipas;

  @Column() fk_testas: number;
  @ManyToOne(() => Testas, (t) => t.klausimai, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_testas' })
  testas: Testas;

  @OneToMany(() => AtsakymoVariantas, (v) => v.klausimas, { cascade: true })
  variantai: AtsakymoVariantas[];
}

@Entity('atsakymo_variantas')
export class AtsakymoVariantas {
  @PrimaryGeneratedColumn() id_atsakymo_variantas: number;
  @Column({ type: 'varchar', length: 255 }) tekstas: string;
  @Column({ type: 'boolean' }) teisingas: boolean;

  @Column() fk_klausimas: number;
  @ManyToOne(() => Klausimas, (k) => k.variantai, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_klausimas' })
  klausimas: Klausimas;
}

@Entity('testo_bandymas')
export class TestoBandymas {
  @PrimaryGeneratedColumn() id_testo_bandymas: number;
  @Column({ type: 'timestamp' }) pradzios_laikas: Date;
  @Column({ type: 'timestamp', nullable: true }) pabaigos_laikas: Date | null;
  @Column({ type: 'double precision', nullable: true }) bendras_ivertinimas: number | null;

  @Column() busena: number;
  @ManyToOne(() => BandymoBusena)
  @JoinColumn({ name: 'busena' })
  bandymoBusena: BandymoBusena;

  @Column() fk_studentas: number;
  @ManyToOne(() => Studentas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_studentas' })
  studentas: Studentas;

  @Column() fk_testas: number;
  @ManyToOne(() => Testas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_testas' })
  testas: Testas;

  @OneToMany(() => Atsakymas, (a) => a.testoBandymas)
  atsakymai: Atsakymas[];
}

@Entity('atsakymas')
export class Atsakymas {
  @PrimaryGeneratedColumn() id_atsakymas: number;
  @Column({ type: 'varchar', length: 255, nullable: true }) irasytas_atsakymas: string | null;
  @Column({ type: 'double precision', nullable: true }) ivertinimas: number | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) di_komentaras: string | null;

  @Column() fk_testo_bandymas: number;
  @ManyToOne(() => TestoBandymas, (b) => b.atsakymai, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_testo_bandymas' })
  testoBandymas: TestoBandymas;

  @Column() fk_klausimas: number;
  @ManyToOne(() => Klausimas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_klausimas' })
  klausimas: Klausimas;

  // Pasirinkti atsakymo variantai (lentelė „pasirenka“)
  @ManyToMany(() => AtsakymoVariantas)
  @JoinTable({
    name: 'pasirenka',
    joinColumn: { name: 'fk_atsakymas', referencedColumnName: 'id_atsakymas' },
    inverseJoinColumn: { name: 'fk_atsakymo_variantas', referencedColumnName: 'id_atsakymo_variantas' },
  })
  pasirinktiVariantai: AtsakymoVariantas[];
}
