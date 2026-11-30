// Naudotojų lentelės (Matas Adomaitis). Naudotojas, Studentas, Dėstytojas ir
// Administratorius turi tą patį id_naudotojas, kaip DB schemoje.
import {
  Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn,
} from 'typeorm';
import { Kategorija, Kursas } from './kursai';

// Bendri visų naudotojų laukai (ne lentelė, o tik pasikartojantys stulpeliai)
export abstract class NaudotojoLaukai {
  @Column({ type: 'varchar', length: 255 }) vardas: string;
  @Column({ type: 'varchar', length: 255 }) pavarde: string;
  @Column({ type: 'varchar', length: 255, unique: true }) elektroninis_pastas: string;
  @Column({ type: 'varchar', length: 255 }) slaptazodis: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) telefono_numeris: string | null;
  @Column({ type: 'date' }) registracijos_data: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) nuotrauka: string | null;
}

@Entity('naudotojas')
export class Naudotojas extends NaudotojoLaukai {
  @PrimaryGeneratedColumn() id_naudotojas: number;
}

@Entity('studentas')
export class Studentas extends NaudotojoLaukai {
  @PrimaryColumn() id_naudotojas: number;
  @Column({ type: 'int', default: 0 }) pazangos_taskai: number;

  // Studento pomėgiai (lentelė „turi“ tarp Studento ir Kategorijos)
  @ManyToMany(() => Kategorija)
  @JoinTable({
    name: 'studento_kategorija',
    joinColumn: { name: 'fk_studentas', referencedColumnName: 'id_naudotojas' },
    inverseJoinColumn: { name: 'fk_kategorija', referencedColumnName: 'id_kategorija' },
  })
  pomegiai: Kategorija[];
}

@Entity('destytojas')
export class Destytojas extends NaudotojoLaukai {
  @PrimaryColumn() id_naudotojas: number;
  @Column({ type: 'varchar', length: 255, nullable: true }) pareigos: string | null;
}

@Entity('administratorius')
export class Administratorius extends NaudotojoLaukai {
  @PrimaryColumn() id_naudotojas: number;
  @Column({ type: 'date' }) darbo_pradzia: string;
  @Column({ type: 'date', nullable: true }) darbo_pabaiga: string | null;
}

@Entity('sertifikatas')
export class Sertifikatas {
  @PrimaryGeneratedColumn() id_sertifikatas: number;
  @Column({ type: 'varchar', length: 255, unique: true }) unikalus_kodas: string;
  @Column({ type: 'date' }) isdavimo_data: string;
  @Column({ type: 'double precision' }) galutinis_pazymys: number;

  @Column() fk_studentas: number;
  @ManyToOne(() => Studentas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_studentas' })
  studentas: Studentas;

  @Column() fk_kursas: number;
  @ManyToOne(() => Kursas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'fk_kursas' })
  kursas: Kursas;
}
