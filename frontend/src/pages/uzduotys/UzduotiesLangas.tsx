// Langas: Užduoties langas
// Panaudojimo atvejis: Pateikti užduotį
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Upload } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { atsisiusti, data, ikelti } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function UzduotiesLangas() {
  return (
    <TikRolems min="Studentas">
      <Uzduotis />
    </TikRolems>
  );
}

function Uzduotis() {
  const { taskId } = useParams();
  const { duomenys: uzduotis, klaida: krovimoKlaida, perkrauti } = useDuomenys(`/uzduotys/${taskId}`);
  const [failas, setFailas] = useState<File | null>(null);
  const [tekstas, setTekstas] = useState("");
  const [klaida, setKlaida] = useState("");
  const [pranesimas, setPranesimas] = useState("");

  async function pateikti() {
    setKlaida("");
    setPranesimas("");
    const forma = new FormData();
    if (failas) forma.append("failas", failas);
    forma.append("tekstas", tekstas);
    try {
      const atsakas = await ikelti(`/uzduotys/${taskId}/sprendimai`, forma);
      setPranesimas(atsakas.pranesimas);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!uzduotis) return <Kraunama klaida={krovimoKlaida} />;
  const sprendimas = uzduotis.manoSprendimas;
  const ivertinta = sprendimas?.busena === "Įvertinta";

  return (
    <Page
      langas="Užduoties langas"
      title={uzduotis.pavadinimas}
      subtitle={`${uzduotis.uzsiemimas} · Terminas: ${data(uzduotis.uzdarymo_data)} · Maksimalus balas: ${uzduotis.maksimalus_ivertinimas}`}
    >
      <Card><CardContent className="pt-5 text-sm">{uzduotis.aprasymas}</CardContent></Card>
      <Pranesimas klaida={klaida} sekme={pranesimas} />

      {sprendimas && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              Mano sprendimas <Badge variant={ivertinta ? "success" : "warning"}>{sprendimas.busena}</Badge>
            </CardTitle>
            <CardDescription>Pateikta {data(sprendimas.pateikimo_data)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {sprendimas.failas && (
              <button className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 hover:bg-accent"
                onClick={() => atsisiusti(`/sprendimai/${sprendimas.id_sprendimas}/failas`, sprendimas.failas)}>
                <Download className="h-3.5 w-3.5" /> {sprendimas.failas}
              </button>
            )}
            {sprendimas.tekstas && <pre className="whitespace-pre-wrap rounded-md bg-muted p-3 font-mono text-xs">{sprendimas.tekstas}</pre>}
            {ivertinta && (
              <div className="rounded-md bg-emerald-50 p-3 text-emerald-900">
                <b>Įvertinimas: {sprendimas.ivertinimas} / {uzduotis.maksimalus_ivertinimas}</b>
                {sprendimas.komentaras && <p>{sprendimas.komentaras}</p>}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!ivertinta && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="text-base">{sprendimas ? "Pateikti iš naujo" : "Pateikti sprendimą"}</CardTitle>
            <CardDescription>Įkelkite failą (iki 10 MB) arba įrašykite sprendimą tekstu (iki 255 simbolių).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Sprendimo failas" hint="Leidžiama: .py, .js, .ts, .java, .c, .cpp, .txt, .md, .pdf, .docx, .zip ir kt.">
              <Input type="file" onChange={(e) => setFailas(e.target.files?.[0] ?? null)} />
            </Field>
            <Field label="arba tekstas">
              <Textarea value={tekstas} maxLength={255} onChange={(e) => setTekstas(e.target.value)} className="font-mono text-xs" />
            </Field>
            <Button onClick={pateikti}><Upload /> Pateikti</Button>
          </CardContent>
        </Card>
      )}
    </Page>
  );
}
