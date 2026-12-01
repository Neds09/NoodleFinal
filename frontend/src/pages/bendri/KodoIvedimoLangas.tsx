// Langas: Kodo įvedimo langas
// Panaudojimo atvejai: Registruotis (neaktyvios paskyros aktyvavimas), Redaguoti profilį (pakeitus el. paštą)
// Navigacija: išeinančių jungčių navigavimo plane nėra (patvirtinus grįžtama į pradžią / profilį)

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import { Field, Page, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { usePrisijungimas } from "@/lib/prisijungimas";

export function KodoIvedimoLangas() {
  const navigate = useNavigate();
  const { prisijungti } = usePrisijungimas();
  // ?nuo=registracija arba ?nuo=profilis – iš kurio lango atėjome
  const [params] = useSearchParams();
  const isProfilio = params.get("nuo") === "profilis";

  const [kodas, setKodas] = useState("");
  const [klaida, setKlaida] = useState("");

  const [pranesimas, setPranesimas] = useState("");

  // Neaktyviai paskyrai galima paprašyti naujo kodo (jei ankstesnis nebegalioja)
  async function naujasKodas() {
    setKlaida("");
    try {
      const atsakas = await api("/auth/registracija/naujas-kodas", "POST", { elektroninis_pastas: params.get("pastas") });
      setPranesimas(atsakas.pranesimas);
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function patvirtinti() {
    setKlaida("");
    try {
      if (isProfilio) {
        await api("/profilis/kodas", "POST", { kodas });
        navigate("/profilis");
      } else {
        const atsakas = await api("/auth/registracija/kodas", "POST", { elektroninis_pastas: params.get("pastas"), kodas });
        prisijungti(atsakas.raktas, atsakas.naudotojas);
        navigate("/");
      }
    } catch (klaida) {
      setKlaida((klaida as Error).message);
    }
  }

  return (
    <Page
      langas="Kodo įvedimo langas"
      title="Patvirtinimo kodas"
      subtitle={isProfilio ? "Kodą išsiuntėme naujuoju el. pašto adresu." : `Kodą išsiuntėme adresu ${params.get("pastas") ?? ""}.`}
    >
      <Card className="mx-auto max-w-sm">
        <CardContent className="space-y-4 pt-5">
          <Pranesimas klaida={klaida} sekme={pranesimas} />
          <Field label="6 skaitmenų kodas" hint="Kodas galioja 15 minučių.">
            <Input
              id="kodas"
              inputMode="numeric"
              maxLength={6}
              value={kodas}
              onChange={(e) => setKodas(e.target.value.replace(/\D/g, ""))}
              className="text-center text-lg tracking-[0.5em]"
            />
          </Field>
          <Button className="w-full" onClick={patvirtinti} disabled={kodas.length !== 6}><KeyRound /> Patvirtinti</Button>
          {!isProfilio && (
            <Button variant="ghost" className="w-full" onClick={naujasKodas}>Siųsti kodą iš naujo</Button>
          )}
        </CardContent>
      </Card>
    </Page>
  );
}
