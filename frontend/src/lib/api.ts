// Kreipiniai į serverį (NestJS valdiklius). Visi adresai prasideda /api.
// Prisijungimo raktas saugomas naršyklėje ir siunčiamas kiekvienoje užklausoje.

const RAKTO_VARDAS = "noodle-raktas";

export function gautiRakta(): string | null {
  return localStorage.getItem(RAKTO_VARDAS);
}

export function issaugotiRakta(raktas: string | null) {
  if (raktas) localStorage.setItem(RAKTO_VARDAS, raktas);
  else localStorage.removeItem(RAKTO_VARDAS);
}

function antrastes(): Record<string, string> {
  const raktas = gautiRakta();
  return raktas ? { Authorization: `Bearer ${raktas}` } : {};
}

// Serverio klaidos pranešimas (NestJS grąžina { message: "..." })
async function klaidosPranesimas(atsakas: Response): Promise<string> {
  try {
    const duomenys = await atsakas.json();
    return Array.isArray(duomenys.message) ? duomenys.message.join(", ") : duomenys.message ?? atsakas.statusText;
  } catch {
    return atsakas.statusText;
  }
}

// GET, POST, PUT, DELETE užklausos su JSON duomenimis
export async function api<T = any>(kelias: string, metodas = "GET", duomenys?: unknown): Promise<T> {
  const atsakas = await fetch("/api" + kelias, {
    method: metodas,
    headers: { ...antrastes(), ...(duomenys !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: duomenys !== undefined ? JSON.stringify(duomenys) : undefined,
  });
  if (!atsakas.ok) throw new Error(await klaidosPranesimas(atsakas));
  return atsakas.json();
}

// Failo įkėlimas (multipart/form-data)
export async function ikelti<T = any>(kelias: string, forma: FormData): Promise<T> {
  const atsakas = await fetch("/api" + kelias, { method: "POST", headers: antrastes(), body: forma });
  if (!atsakas.ok) throw new Error(await klaidosPranesimas(atsakas));
  return atsakas.json();
}

// Failo atsisiuntimas (su prisijungimo raktu)
export async function atsisiusti(kelias: string, pavadinimas: string) {
  const atsakas = await fetch("/api" + kelias, { headers: antrastes() });
  if (!atsakas.ok) throw new Error(await klaidosPranesimas(atsakas));
  const nuoroda = document.createElement("a");
  nuoroda.href = URL.createObjectURL(await atsakas.blob());
  nuoroda.download = pavadinimas;
  nuoroda.click();
}

// Datos ir laiko rodymas lietuvišku formatu
export function data(reiksme: string | null | undefined): string {
  if (!reiksme) return "–";
  return new Date(reiksme).toLocaleString("lt-LT", { dateStyle: "short", timeStyle: reiksme.length > 10 ? "short" : undefined });
}
