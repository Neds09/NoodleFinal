// Pažangos lentelės (Aistis Šimoliūnas): Dalyvis, Apdovanojimas, Gautas apdovanojimas
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Kursas } from './kursai';
import { Administratorius, Studentas } from './naudotojai';
import { RegistracijosBusena } from './zinynai';

// Dalyvis – studento registracija į kursą
@Entity('dalyvis')
export class Dalyvis {
  @PrimaryGeneratedColumn() id_dalyvis: number;
  @Column({ type: 'date' }) registracijos_data: string;
  @Column({ type: 'double precision', default: 0 }) baigtumo_procentas: number;
  @Column({ type: 'double precision', default: 0 }) rizikos_lygis: number;
  @Column({ type: 'timestamp' }) paskutinis_aktyvumas: Date;

  @Column() busena: number;
  @ManyToOne(() => RegistracijosBusena)
  @JoinColumn({ name: 'busena' })
  registracijosBusena: RegistracijosBusena;

  @Column() fk_kursas: number;
  @ManyToOne(() => Kursas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_kursas' })
  kursas: Kursas;

  @Column() fk_studentas: number;
  @ManyToOne(() => Studentas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_studentas' })
  studentas: Studentas;
}

@Entity('apdovanojimas')
export class Apdovanojimas {
  @PrimaryGeneratedColumn() id_apdovanojimas: number;
  @Column({ type: 'varchar', length: 255 }) pavadinimas: string;
  // Kriterijaus kodas, pvz. „BAIGTUMAS:100“, „TESTAI:1“, „UZDUOTYS:2“
  @Column({ type: 'varchar', length: 255 }) kriterijus: string;
  @Column({ type: 'int' }) suteikiami_taskai: number;

  @Column() fk_kursas: number;
  @ManyToOne(() => Kursas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_kursas' })
  kursas: Kursas;
}

@Entity('gautas_apdovanojimas')
export class GautasApdovanojimas {
  @PrimaryGeneratedColumn() id_gautas_apdovanojimas: number;
  @Column({ type: 'date' }) suteikimo_data: string;

  @Column() fk_apdovanojimas: number;
  @ManyToOne(() => Apdovanojimas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_apdovanojimas' })
  apdovanojimas: Apdovanojimas;

  @Column() fk_studentas: number;
  @ManyToOne(() => Studentas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_studentas' })
  studentas: Studentas;

  @Column() fk_administratorius: number;
  @ManyToOne(() => Administratorius, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_administratorius' })
  administratorius: Administratorius;
}
