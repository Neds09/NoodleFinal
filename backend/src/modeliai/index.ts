// Visi modeliai (MVC „Model“ dalis) – po vieną klasę kiekvienai DB lentelei
import { Kategorija, Kursas, Uzsiemimas } from './kursai';
import { Administratorius, Destytojas, Naudotojas, Sertifikatas, Studentas } from './naudotojai';
import { Apdovanojimas, Dalyvis, GautasApdovanojimas } from './pazanga';
import {
  BandymoBusena, KlausimoTipas, KursoBusena, RegistracijosBusena, SprendimoBusena, SudetingumoLygis,
} from './zinynai';

export * from './kursai';
export * from './naudotojai';
export * from './pazanga';
export * from './zinynai';

export const VISI_MODELIAI = [
  Naudotojas, Studentas, Destytojas, Administratorius, Sertifikatas,
  Kategorija, Kursas, Uzsiemimas,
  Dalyvis, Apdovanojimas, GautasApdovanojimas,
  KlausimoTipas, BandymoBusena, SprendimoBusena, KursoBusena, SudetingumoLygis, RegistracijosBusena,
];
