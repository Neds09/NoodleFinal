// Visi modeliai (MVC „Model“ dalis) – po vieną klasę kiekvienai DB lentelei
import { Kategorija, Kursas, Uzsiemimas } from './kursai';
import { Administratorius, Destytojas, Naudotojas, Sertifikatas, Studentas } from './naudotojai';
import { Apdovanojimas, Dalyvis, GautasApdovanojimas } from './pazanga';
import { Atsakymas, AtsakymoVariantas, Klausimas, Testas, TestoBandymas } from './testai';
import { Sprendimas, Uzduotis } from './uzduotys';
import {
  BandymoBusena, KlausimoTipas, KursoBusena, RegistracijosBusena, SprendimoBusena, SudetingumoLygis,
} from './zinynai';

export * from './kursai';
export * from './naudotojai';
export * from './pazanga';
export * from './testai';
export * from './uzduotys';
export * from './zinynai';

export const VISI_MODELIAI = [
  Naudotojas, Studentas, Destytojas, Administratorius, Sertifikatas,
  Kategorija, Kursas, Uzsiemimas,
  Testas, Klausimas, AtsakymoVariantas, TestoBandymas, Atsakymas,
  Uzduotis, Sprendimas,
  Dalyvis, Apdovanojimas, GautasApdovanojimas,
  KlausimoTipas, BandymoBusena, SprendimoBusena, KursoBusena, SudetingumoLygis, RegistracijosBusena,
];
