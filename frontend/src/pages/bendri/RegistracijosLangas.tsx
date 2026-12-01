// Langas: Registracijos langas
// Panaudojimo atvejis: Registruotis
// Navigacija: → Kodo įvedimo langas (išsiuntus patvirtinimo kodą)

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { Field, Page, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { PomegiuPasirinkimas } from "./PomegiuPasirinkimas";

export function RegistracijosLangas() {
  const navigate = useNavigate();
  const [vardas, setVardas] = useState("");
  const [pavarde, setPavarde] = useState("");
  const [elPastas, setElPastas] = useState("");
  const [telefonas, setTelefonas] = useState("");
  const [slaptazodis, setSlaptazodis] = useState("");
  const [pomegiai, setPomegiai] = useState<number[]>([]);
  const [klaida, setKlaida] = useState("");

  async function registruotis() {
    setKlaida("");
    try {
      await api("/auth/registracija", "POST", {
        vardas, pavarde, elektroninis_pastas: elPastas, slaptazodis, telefono_numeris: telefonas, pomegiai,
      });
      navigate(`/kodas?nuo=registracija&pastas=${encodeURIComponent(elPastas)}`);
    } catch (klaida) {
      setKlaida((klaida as Error).message);
    }
  }

  return (
    <Page langas="Registracijos langas" title="Registracija" subtitle="Po registracijos el. paštu gausite patvirtinimo kodą.">
      <Card className="mx-auto max-w-xl">
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><Pranesimas klaida={klaida} /></div>
          <Field label="Vardas"><Input value={vardas} onChange={(e) => setVardas(e.target.value)} /></Field>
          <Field label="Pavardė"><Input value={pavarde} onChange={(e) => setPavarde(e.target.value)} /></Field>
          <Field label="El. paštas"><Input type="email" value={elPastas} onChange={(e) => setElPastas(e.target.value)} /></Field>
          <Field label="Telefono numeris (nebūtina)"><Input value={telefonas} onChange={(e) => setTelefonas(e.target.value)} /></Field>
          <Field label="Slaptažodis" hint="Bent 8 simboliai">
            <Input type="password" value={slaptazodis} onChange={(e) => setSlaptazodis(e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Pomėgių sritys" hint="Pagal jas rekomenduojami kursai">
              <PomegiuPasirinkimas pasirinktos={pomegiai} onChange={setPomegiai} />
            </Field>
          </div>
          <Button className="sm:col-span-2" onClick={registruotis}><UserPlus /> Registruotis</Button>
        </CardContent>
      </Card>
    </Page>
  );
}
