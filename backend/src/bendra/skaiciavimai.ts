// Grynosios skaičiavimo funkcijos (be DB), kurias naudoja valdikliai.
// Atskirtos tam, kad jas būtų galima patikrinti Jest vienetų testais (skaiciavimai.spec.ts).

export function suapvalinti(skaicius: number): number {
  return Math.round(skaicius * 10) / 10;
}

// Uždarasis klausimas: visi balai, jei pasirinkti lygiai visi teisingi variantai, kitaip 0
export function ivertintiUzdaraji(teisingi: number[], pasirinkti: number[], maksimalus: number): number {
  const a = [...new Set(teisingi)].sort((x, y) => x - y);
  const b = [...new Set(pasirinkti)].sort((x, y) => x - y);
  return a.length === b.length && a.every((v, i) => v === b[i]) ? maksimalus : 0;
}

// Sprendimas vėluoja, jei pateiktas po uždarymo dienos pabaigos
export function arVeluoja(pateikimoData: Date, uzdarymoData: string): boolean {
  return pateikimoData > new Date(uzdarymoData + 'T23:59:59');
}

// XP už testą: iki 10 taškų pagal geriausią rezultatą
export function testoXp(balas: number | null, maksimalus: number): number {
  if (balas === null || maksimalus <= 0) return 0;
  return Math.round((balas / maksimalus) * 10);
}

export const XP = { UZ_UZDUOTI: 5, UZ_UZSIEMIMA: 20, UZ_DIENA: 5 };

// Galutinis pažymys dešimtbalėje sistemoje iš darbų vidurkio procentais
export function galutinisPazymys(vidurkisProc: number | null): number {
  return suapvalinti((vidurkisProc ?? 0) / 10);
}

// Kurso reikalavimai saugomi tekstu „1,4“ – reikalaujamų kursų id
export function reikalavimuId(reikalavimai: string | null | undefined): number[] {
  if (!reikalavimai) return [];
  return reikalavimai.split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x > 0);
}

export interface RizikosDuomenys {
  neaktyvusDienu: number; // dienos nuo paskutinio prisijungimo / veiklos
  baigtumas: number; // faktinis baigtumas %
  tiketinasBaigtumas: number; // kiek % darbų terminai jau praėjo
  vidurkisProc: number | null; // testų ir užduočių vidurkis %
  praleistiTerminai: number; // nepateiktos užduotys ir neatlikti testai, kurių terminas praėjo
}

export const RIZIKOS_RIBA = 50;

// Rizikos balas 0–100: aktyvumas (iki 30), pažangos tempas (iki 25), rezultatai (iki 25), praleisti terminai (iki 20)
export function rizikosBalas(d: RizikosDuomenys): { balas: number; priezastys: string[] } {
  const priezastys: string[] = [];
  let balas = 0;

  balas += Math.min(30, d.neaktyvusDienu * 2);
  if (d.neaktyvusDienu >= 7) priezastys.push(`neaktyvus ${d.neaktyvusDienu} d.`);

  const atsilikimas = Math.max(0, d.tiketinasBaigtumas - d.baigtumas);
  balas += (atsilikimas / 100) * 25;
  if (atsilikimas >= 30) priezastys.push(`atsilieka nuo tempo ${Math.round(atsilikimas)} %`);

  if (d.vidurkisProc === null) {
    balas += 10;
  } else {
    balas += ((100 - d.vidurkisProc) / 100) * 25;
    if (d.vidurkisProc < 50) priezastys.push(`žemi rezultatai (${d.vidurkisProc} %)`);
  }

  balas += Math.min(20, d.praleistiTerminai * 10);
  if (d.praleistiTerminai > 0) priezastys.push(`praleisti terminai: ${d.praleistiTerminai}`);

  return { balas: suapvalinti(Math.min(100, balas)), priezastys };
}

export interface RekomendacijosDuomenys {
  kursoKategorijos: number[];
  kursoLygis: number;
  pomegiai: number[];
  baigtuKursuKategorijos: number[];
  geruRezultatuKategorijos: number[]; // kategorijos, kuriose studento vidurkis ≥ 70 %
  auksciausiasBaigtasLygis: number; // 0 – jei baigtų kursų nėra
  panasiuStudentuSkaicius: number; // kiek panašių studentų (turinčių bendrų kursų) mokosi šiame kurse
  dalyviuSkaicius: number;
}

export function rekomendacijosBalas(d: RekomendacijosDuomenys): { balas: number; priezastys: string[] } {
  const priezastys: string[] = [];
  let balas = 0;
  const sutampa = (a: number[]) => d.kursoKategorijos.some((k) => a.includes(k));

  if (sutampa(d.pomegiai)) { balas += 3; priezastys.push('atitinka jūsų pomėgius'); }
  if (sutampa(d.baigtuKursuKategorijos)) { balas += 2; priezastys.push('tęsia jūsų baigtų kursų temą'); }
  if (sutampa(d.geruRezultatuKategorijos)) { balas += 1.5; priezastys.push('srityje, kurioje jūsų rezultatai geri'); }
  if (d.auksciausiasBaigtasLygis > 0 && d.kursoLygis === Math.min(3, d.auksciausiasBaigtasLygis + 1)) {
    balas += 1; priezastys.push('kitas sudėtingumo lygis');
  }
  if (d.panasiuStudentuSkaicius > 0) {
    balas += Math.min(2, d.panasiuStudentuSkaicius * 0.5);
    priezastys.push(`renkasi panašūs studentai (${d.panasiuStudentuSkaicius})`);
  }
  balas += Math.min(d.dalyviuSkaicius, 20) / 20; // populiarumas
  return { balas: Math.round(balas * 100) / 100, priezastys };
}
