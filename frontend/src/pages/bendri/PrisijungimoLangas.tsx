// Langas: Prisijungimo langas
// Panaudojimo atvejis: Prisijungti
// Navigacija: → Pagrindinis langas (sėkmingai prisijungus)

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { Field, Page, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { usePrisijungimas } from "@/lib/prisijungimas";

export function PrisijungimoLangas() {
  const navigate = useNavigate();
  const { prisijungti } = usePrisijungimas();
  const [elPastas, setElPastas] = useState("");
  const [slaptazodis, setSlaptazodis] = useState("");
  const [klaida, setKlaida] = useState("");

  async function pateikti(e: React.FormEvent) {
    e.preventDefault();
    setKlaida("");
    try {
      const atsakas = await api("/auth/prisijungimas", "POST", { elektroninis_pastas: elPastas, slaptazodis });
      prisijungti(atsakas.raktas, atsakas.naudotojas);
      navigate("/");
    } catch (klaida) {
      setKlaida((klaida as Error).message);
    }
  }

  return (
    <Page langas="Prisijungimo langas" title="Prisijungimas">
      <Card className="mx-auto max-w-sm">
        <CardContent className="pt-5">
          <form onSubmit={pateikti} className="space-y-4">
            <Pranesimas klaida={klaida} />
            {klaida.includes("neaktyvuota") && (
              <Link to={`/kodas?nuo=registracija&pastas=${encodeURIComponent(elPastas)}`} className="block text-sm font-medium text-primary underline">
                Įvesti patvirtinimo kodą
              </Link>
            )}
            <Field label="El. paštas"><Input id="pastas" type="email" value={elPastas} onChange={(e) => setElPastas(e.target.value)} /></Field>
            <Field label="Slaptažodis"><Input id="slaptazodis" type="password" value={slaptazodis} onChange={(e) => setSlaptazodis(e.target.value)} /></Field>
            <Button type="submit" className="w-full"><LogIn /> Prisijungti</Button>
            <p className="text-center text-sm text-muted-foreground">
              Neturite paskyros? <Link to="/registruotis" className="font-medium text-primary underline">Registruokitės</Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </Page>
  );
}
