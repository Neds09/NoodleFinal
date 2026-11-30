// Prisijungusio naudotojo informacija, prieinama visiems langams.
// Rolė nustatoma serveryje pagal tai, kurioje lentelėje yra naudotojas.

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, gautiRakta, issaugotiRakta } from "@/lib/api";

export type Role = "Svečias" | "Studentas" | "Dėstytojas" | "Administratorius";

const LYGIAI: Record<Role, number> = { Svečias: 0, Studentas: 1, Dėstytojas: 2, Administratorius: 3 };

// Rolės hierarchinės (kaip PA diagramoje): aukštesnė rolė gali atlikti visus žemesnės rolės veiksmus
export function turiTeises(role: Role, minimali: Role): boolean {
  return LYGIAI[role] >= LYGIAI[minimali];
}

export interface Naudotojas {
  id: number;
  role: Exclude<Role, "Svečias">;
  vardas: string;
}

interface PrisijungimoKontekstas {
  naudotojas: Naudotojas | null;
  role: Role;
  prisijungti: (raktas: string, naudotojas: Naudotojas) => void;
  atsijungti: () => void;
}

const Kontekstas = createContext<PrisijungimoKontekstas>({
  naudotojas: null, role: "Svečias", prisijungti: () => {}, atsijungti: () => {},
});

export function PrisijungimoTiekejas({ children }: { children: ReactNode }) {
  const [naudotojas, setNaudotojas] = useState<Naudotojas | null>(null);
  const [patikrinta, setPatikrinta] = useState(false);

  // Atnaujinus puslapį – patikriname, ar išsaugotas raktas dar galioja
  useEffect(() => {
    if (!gautiRakta()) {
      setPatikrinta(true);
      return;
    }
    api<Naudotojas>("/auth/as")
      .then(setNaudotojas)
      .catch(() => issaugotiRakta(null))
      .finally(() => setPatikrinta(true));
  }, []);

  function prisijungti(raktas: string, n: Naudotojas) {
    issaugotiRakta(raktas);
    setNaudotojas(n);
  }

  function atsijungti() {
    api("/auth/atsijungimas", "POST").catch(() => {});
    issaugotiRakta(null);
    setNaudotojas(null);
  }

  if (!patikrinta) return null;
  return (
    <Kontekstas.Provider value={{ naudotojas, role: naudotojas?.role ?? "Svečias", prisijungti, atsijungti }}>
      {children}
    </Kontekstas.Provider>
  );
}

export function usePrisijungimas() {
  return useContext(Kontekstas);
}
