// Langas: Medžiagos įkėlimo langas
// Panaudojimo atvejis: Įkelti mokomąją medžiagą (užsiėmimas pasirenkamas Kurso užsiėmimų sąrašo lange)
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Upload } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ikelti } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function MedziagosIkelimoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Ikelimas />
    </TikRolems>
  );
}

function Ikelimas() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { duomenys, klaida: krovimoKlaida, perkrauti } = useDuomenys(`/kursai/${id}/uzsiemimai`);
  const [failas, setFailas] = useState<File | null>(null);
  const [klaida, setKlaida] = useState("");
  const [pranesimas, setPranesimas] = useState("");

  async function ikeltiFaila() {
    setKlaida("");
    setPranesimas("");
    if (!failas) return setKlaida("Pasirinkite failą");
    const forma = new FormData();
    forma.append("failas", failas);
    try {
      const atsakas = await ikelti(`/uzsiemimai/${params.get("uzsiemimas")}/medziaga`, forma);
      setPranesimas(`${atsakas.pranesimas}: ${atsakas.failas}`);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!duomenys) return <Kraunama klaida={krovimoKlaida} />;
  const uzsiemimas = duomenys.uzsiemimai.find((u: any) => String(u.id_uzsiemimas) === params.get("uzsiemimas"));
  if (!uzsiemimas) return <Kraunama klaida="Užsiėmimas nerastas" />;

  return (
    <Page langas="Medžiagos įkėlimo langas" title="Įkelti mokomąją medžiagą" subtitle={`${duomenys.kursas.pavadinimas} · ${uzsiemimas.eiles_numeris}. ${uzsiemimas.pavadinimas}`}>
      <Pranesimas klaida={klaida} sekme={pranesimas} />
      <Card className="max-w-xl">
        <CardContent className="space-y-4 pt-5">
          <p className="text-sm">Dabartinė medžiaga: {uzsiemimas.medziaga ?? "neįkelta"}</p>
          <Field label="Failas" hint="Vaizdo įrašas (MP4, WEBM), dokumentas (PDF, DOCX, XLSX), pateiktis (PPTX), tekstinis turinys (TXT, MD), paveikslėlis ar ZIP, iki 10 MB. Užsiėmimui priskiriamas vienas failas – naujas pakeičia ankstesnį.">
            <Input type="file" onChange={(e) => setFailas(e.target.files?.[0] ?? null)} />
          </Field>
          <Button onClick={ikeltiFaila}><Upload /> Įkelti</Button>
        </CardContent>
      </Card>
    </Page>
  );
}
