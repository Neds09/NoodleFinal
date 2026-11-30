// Grynosios skaičiavimo funkcijos (be DB), kurias naudoja valdikliai.
// Atskirtos tam, kad jas būtų galima patikrinti Jest vienetų testais (skaiciavimai.spec.ts).

export function suapvalinti(skaicius: number): number {
  return Math.round(skaicius * 10) / 10;
}

// Kurso reikalavimai saugomi tekstu „1,4“ – reikalaujamų kursų id
export function reikalavimuId(reikalavimai: string | null | undefined): number[] {
  if (!reikalavimai) return [];
  return reikalavimai.split(',').map((x) => Number(x.trim())).filter((x) => Number.isInteger(x) && x > 0);
}
