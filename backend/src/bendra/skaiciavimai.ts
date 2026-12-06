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

// Kurso reikalavimai saugomi tekstu „1,4“ – reikalaujamų kursų id
export function reikalavimuId(reikalavimai: string | null | undefined): number[] {
  if (!reikalavimai) return [];
  return reikalavimai.split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x > 0);
}
