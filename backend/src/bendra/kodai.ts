// Patvirtinimo kodų saugykla (registracijai ir el. pašto keitimui).
// Kodai laikomi serverio atmintyje 15 minučių – atskiros lentelės jiems nereikia.
interface IssaugotasKodas<T> {
  kodas: string;
  galiojaIki: number;
  duomenys: T;
}

const kodai = new Map<string, IssaugotasKodas<unknown>>();

export function sukurtiKoda<T>(raktas: string, duomenys: T): string {
  const kodas = String(Math.floor(100000 + Math.random() * 900000));
  kodai.set(raktas, { kodas, galiojaIki: Date.now() + 15 * 60 * 1000, duomenys });
  return kodas;
}

// Grąžina išsaugotus duomenis, jei kodas teisingas ir dar galioja, kitaip – null
export function patikrintiKoda<T>(raktas: string, kodas: string): T | null {
  const irasas = kodai.get(raktas);
  if (!irasas || irasas.galiojaIki < Date.now() || irasas.kodas !== kodas.trim()) return null;
  kodai.delete(raktas);
  return irasas.duomenys as T;
}
