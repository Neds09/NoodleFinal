// Žinynų (enumeracijų) lentelės. Kiekviena turi id ir name, kaip DB schemoje.
import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('klausimo_tipas')
export class KlausimoTipas {
  @PrimaryColumn() id_klausimo_tipas: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

@Entity('bandymo_busena')
export class BandymoBusena {
  @PrimaryColumn() id_bandymo_busena: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

@Entity('sprendimo_busena')
export class SprendimoBusena {
  @PrimaryColumn() id_sprendimo_busena: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

@Entity('kurso_busena')
export class KursoBusena {
  @PrimaryColumn() id_kurso_busena: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

@Entity('sudetingumo_lygis')
export class SudetingumoLygis {
  @PrimaryColumn() id_sudetingumo_lygis: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

@Entity('registracijos_busena')
export class RegistracijosBusena {
  @PrimaryColumn() id_registracijos_busena: number;
  @Column({ type: 'varchar', length: 255 }) name: string;
}

// Reikšmės, kurias naudoja programos kodas (sutampa su žinynų įrašais)
export const KLAUSIMO_TIPAS = { UZDARAS: 1, ATVIRAS: 2 };
export const BANDYMO_BUSENA = { VYKSTA: 1, BAIGTAS: 2, LAIKAS_BAIGESI: 3 };
export const SPRENDIMO_BUSENA = { PATEIKTA: 1, VELUOJAMA: 2, IVERTINTA: 3 };
export const KURSO_BUSENA = { LAUKIA_PATVIRTINIMO: 1, PASKELBTAS: 2, GRAZINTAS_TAISYTI: 3, ARCHYVUOTAS: 4 };
export const SUDETINGUMO_LYGIS = { PRADEDANTIS: 1, VIDUTINIS: 2, PAZENGES: 3 };
export const REGISTRACIJOS_BUSENA = { AKTYVI: 1, BAIGTA: 2, NUTRAUKTA: 3 };

export const ZINYNU_REIKSMES = [
  { lentele: KlausimoTipas, id: 'id_klausimo_tipas', reiksmes: ['Uždaras', 'Atviras'] },
  { lentele: BandymoBusena, id: 'id_bandymo_busena', reiksmes: ['Vyksta', 'Baigtas', 'Laikas baigėsi'] },
  { lentele: SprendimoBusena, id: 'id_sprendimo_busena', reiksmes: ['Pateikta', 'Vėluojama', 'Įvertinta'] },
  { lentele: KursoBusena, id: 'id_kurso_busena', reiksmes: ['Laukia patvirtinimo', 'Paskelbtas', 'Grąžintas taisyti', 'Archyvuotas'] },
  { lentele: SudetingumoLygis, id: 'id_sudetingumo_lygis', reiksmes: ['Pradedantis', 'Vidutinis', 'Pažengęs'] },
  { lentele: RegistracijosBusena, id: 'id_registracijos_busena', reiksmes: ['Aktyvi', 'Baigta', 'Nutraukta'] },
];
