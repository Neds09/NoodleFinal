// Langas: Profilio redagavimo langas
// Panaudojimo atvejis: Redaguoti profilį (duomenys, nuotrauka, pomėgių sritys)
// Navigacija: → Kodo įvedimo langas (jei pakeistas el. paštas)

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api, ikelti } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { PomegiuPasirinkimas } from "@/pages/bendri/PomegiuPasirinkimas";
import { Nuotrauka } from "./ProfilioLangas";

export function ProfilioRedagavimoLangas() {
  return (
    <TikRolems min="Studentas">
      <Redagavimas />
    </TikRolems>
  );
}

function Redagavimas() {
  const navigate = useNavigate();
  const { duomenys: profilis, klaida: krovimoKlaida, perkrauti } = useDuomenys("/profilis");

  const [vardas, setVardas] = useState("");
  const [pavarde, setPavarde] = useState("");
  const [elPastas, setElPastas] = useState("");
  const [telefonas, setTelefonas] = useState("");
  const [pareigos, setPareigos] = useState("");
  const [naujasSlaptazodis, setNaujasSlaptazodis] = useState("");
  const [pomegiai, setPomegiai] = useState<number[]>([]);
  const [klaida, setKlaida] = useState("");

  // Užpildome formą esamais duomenimis
  useEffect(() => {
    if (!profilis) return;
    setVardas(profilis.vardas);
    setPavarde(profilis.pavarde);
    setElPastas(profilis.elektroninis_pastas);
    setTelefonas(profilis.telefono_numeris ?? "");
    setPareigos(profilis.pareigos ?? "");
    setPomegiai((profilis.pomegiai ?? []).map((k: any) => k.id_kategorija));
  }, [profilis]);

  const [nuotraukosPranesimas, setNuotraukosPranesimas] = useState("");

  // Nuotrauka įkeliama atskirai, iškart ją pasirinkus
  async function keistiNuotrauka(failas: File | undefined) {
    if (!failas) return;
    setKlaida("");
    const forma = new FormData();
    forma.append("failas", failas);
    try {
      const atsakas = await ikelti("/profilis/nuotrauka", forma);
      setNuotraukosPranesimas(atsakas.pranesimas);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function issaugoti() {
    setKlaida("");
    try {
      const atsakas = await api("/profilis", "PUT", {
        vardas, pavarde, elektroninis_pastas: elPastas, telefono_numeris: telefonas,
        naujas_slaptazodis: naujasSlaptazodis || undefined,
        pomegiai: profilis.yraStudentas ? pomegiai : undefined,
        pareigos: profilis.yraDestytojas ? pareigos : undefined,
      });
      // Pakeitus el. paštą reikia patvirtinti kodą
      navigate(atsakas.reikiaKodo ? "/kodas?nuo=profilis" : "/profilis");
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!profilis) return <Kraunama klaida={krovimoKlaida} />;

  return (
    <Page langas="Profilio redagavimo langas" title="Profilio redagavimas">
      <Card className="max-w-2xl">
        <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><Pranesimas klaida={klaida} sekme={nuotraukosPranesimas} /></div>
          <div className="flex items-center gap-4 sm:col-span-2">
            <Nuotrauka id={profilis.id_naudotojas} turi={profilis.turiNuotrauka} />
            <Field label="Nuotrauka" hint="PNG, JPG arba WEBP, iki 2 MB">
              <Input id="nuotrauka" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(e) => keistiNuotrauka(e.target.files?.[0])} />
            </Field>
          </div>
          <Field label="Vardas"><Input value={vardas} onChange={(e) => setVardas(e.target.value)} /></Field>
          <Field label="Pavardė"><Input value={pavarde} onChange={(e) => setPavarde(e.target.value)} /></Field>
          <Field label="El. paštas" hint="Pakeitus reikės patvirtinti kodu">
            <Input type="email" value={elPastas} onChange={(e) => setElPastas(e.target.value)} />
          </Field>
          <Field label="Telefono numeris"><Input value={telefonas} onChange={(e) => setTelefonas(e.target.value)} /></Field>
          <Field label="Naujas slaptažodis" hint="Palikite tuščią, jei nekeičiate">
            <Input type="password" value={naujasSlaptazodis} onChange={(e) => setNaujasSlaptazodis(e.target.value)} />
          </Field>
          {profilis.yraDestytojas && (
            <Field label="Pareigos"><Input value={pareigos} onChange={(e) => setPareigos(e.target.value)} /></Field>
          )}
          {profilis.yraStudentas && (
            <div className="sm:col-span-2">
              <Field label="Pomėgių sritys"><PomegiuPasirinkimas pasirinktos={pomegiai} onChange={setPomegiai} /></Field>
            </div>
          )}
          <Button className="sm:col-span-2 sm:w-fit" onClick={issaugoti}><Save /> Išsaugoti</Button>
        </CardContent>
      </Card>
    </Page>
  );
}
