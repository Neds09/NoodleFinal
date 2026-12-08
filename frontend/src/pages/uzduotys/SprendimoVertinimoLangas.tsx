// Langas: Sprendimo vertinimo langas
// Panaudojimo atvejis: Įvertinti užduotį (su DI pagalba arba rankiniu būdu)
// Navigacija: išeinančių jungčių nėra

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bot, Download, Loader2, Send } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, atsisiusti, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function SprendimoVertinimoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Vertinimas />
    </TikRolems>
  );
}

function Vertinimas() {
  const { id, taskId, sid } = useParams();
  const navigate = useNavigate();
  const { duomenys: s, klaida: krovimoKlaida } = useDuomenys(`/sprendimai/${sid}`);

  const [pasirinktasBudas, setBudas] = useState<"DI" | "Rankinis">("DI");
  const [kraunasi, setKraunasi] = useState(false);
  const [balas, setBalas] = useState("");
  const [komentaras, setKomentaras] = useState("");
  const [diPasiule, setDiPasiule] = useState(false);
  // Vertinimo kriterijai (parametrai), kuriuos dėstytojas perduoda DI kartu su sprendimu
  const [kriterijai, setKriterijai] = useState("");
  const [klaida, setKlaida] = useState("");

  // Jei sprendimas jau įvertintas – rodome esamą įvertinimą
  useEffect(() => {
    if (s?.ivertinimas !== null && s?.ivertinimas !== undefined) {
      setBalas(String(s.ivertinimas));
      setKomentaras(s.komentaras ?? "");
    }
  }, [s]);

  // Kreipimasis į DI vertinimo valdiklį, kuris per DI sąsają kreipiasi į Gemini API
  async function gautiDiPasiulyma() {
    setKraunasi(true);
    setKlaida("");
    try {
      const pasiulymas = await api(`/di/sprendimai/${sid}`, "POST", { kriterijai });
      setBalas(String(pasiulymas.balas));
      setKomentaras(pasiulymas.komentaras);
      setDiPasiule(true);
    } catch (e) {
      setKlaida((e as Error).message);
      setBudas("Rankinis");
    } finally {
      setKraunasi(false);
    }
  }

  async function patvirtinti() {
    setKlaida("");
    try {
      const atsakas = await api(`/sprendimai/${sid}/ivertinimas`, "POST", {
        ivertinimas: Number(balas), komentaras, vertino_di: budas === "DI" && diPasiule,
      });
      navigate(`/kursai/${id}/uzduotys/${taskId}/sprendimai`, { state: { pranesimas: atsakas.pranesimas } });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  if (!s) return <Kraunama klaida={krovimoKlaida} />;
  const maks = s.uzduotis.maksimalus_ivertinimas;
  // DI vertina tik sprendimą, pateiktą vien tekstu; su failu (vien failas arba failas ir tekstas) – tik rankinis vertinimas
  const diGalima = !s.failas && !!s.tekstas;
  const budas = diGalima ? pasirinktasBudas : "Rankinis";

  return (
    <Page
      langas="Sprendimo vertinimo langas"
      title={`Vertinti: ${s.studentas}`}
      subtitle={`${s.uzduotis.pavadinimas} · pateikta ${data(s.pateikimo_data)} · ${s.busena}`}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Sprendimas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {s.failas && (
              <Button variant="outline" size="sm" onClick={() => atsisiusti(`/sprendimai/${sid}/failas`, s.failas)}>
                <Download /> {s.failas}
              </Button>
            )}
            {s.tekstas && <pre className="overflow-auto whitespace-pre-wrap rounded-md bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">{s.tekstas}</pre>}
            <p className="text-sm text-muted-foreground">{s.uzduotis.aprasymas}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Vertinimas</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Field label="Vertinimo būdas">
              <div className="flex gap-2">
                <Button size="sm" variant={budas === "DI" ? "default" : "outline"} onClick={() => setBudas("DI")} disabled={!diGalima}><Bot /> Su DI pagalba</Button>
                <Button size="sm" variant={budas === "Rankinis" ? "default" : "outline"} onClick={() => setBudas("Rankinis")}>Rankinis</Button>
              </div>
            </Field>

            {!diGalima && (
              <p className="text-sm text-muted-foreground">
                {s.failas && s.tekstas
                  ? "Pateiktas failas ir tekstas – DI tokių sprendimų nevertina, vertinkite rankiniu būdu."
                  : "Pateiktas failas – DI failų nevertina, vertinkite rankiniu būdu."}
              </p>
            )}
            {budas === "DI" && (
              <Field label="Vertinimo kriterijai DI" hint="Pvz.: veikia su visais įvesties atvejais – 5 t., tvarkingas kodas – 3 t., komentarai – 2 t.">
                <Textarea id="kriterijai" value={kriterijai} onChange={(e) => setKriterijai(e.target.value)} />
              </Field>
            )}
            {budas === "DI" && (
              <Button variant="secondary" onClick={gautiDiPasiulyma} disabled={kraunasi}>
                {kraunasi ? <Loader2 className="animate-spin" /> : <Bot />} Gauti DI pasiūlymą
              </Button>
            )}
            <Pranesimas klaida={klaida} />

            <Field label={`Balas (0–${maks})`}>
              <Input id="balas" type="number" min={0} max={maks} value={balas} onChange={(e) => setBalas(e.target.value)} />
            </Field>
            <Field label="Komentaras">
              <Textarea maxLength={255} value={komentaras} onChange={(e) => setKomentaras(e.target.value)} />
            </Field>
            <Button onClick={patvirtinti} disabled={balas === ""}><Send /> Patvirtinti įvertinimą</Button>
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
