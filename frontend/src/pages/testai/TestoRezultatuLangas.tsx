// Langas: Testo rezultatų langas
// Panaudojimo atvejai: Peržiūrėti testo įvertinimą, Spręsti testą
// Studentas mato savo bandymus; kurso dėstytojas – visų kurso studentų bandymus ir gali rankiniu būdu
// įvertinti atviruosius atsakymus, kurių DI neįvertino (DI buvo nepasiekiamas).
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { useParams } from "react-router-dom";
import { Bot, CheckCircle2, CircleDot, Clock, Save, XCircle } from "lucide-react";
import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { api, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function TestoRezultatuLangas() {
  return (
    <TikRolems min="Studentas">
      <Rezultatai />
    </TikRolems>
  );
}

function Rezultatai() {
  const { testId } = useParams();
  const [bandymoId, setBandymoId] = useState("");
  const { duomenys: r, klaida, perkrauti } = useDuomenys(`/testai/${testId}/rezultatai${bandymoId ? `?bandymas=${bandymoId}` : ""}`);
  const [balai, setBalai] = useState<Record<number, string>>({});
  const [pranesimas, setPranesimas] = useState("");
  const [vertinimoKlaida, setVertinimoKlaida] = useState("");

  if (!r) return <Kraunama klaida={klaida} />;
  const pasirinktas = r.bandymai.find((b: any) => b.id_testo_bandymas === r.pasirinktasId);

  // Dėstytojas įvertina atvirąjį atsakymą rankiniu būdu
  async function ivertinti(id_atsakymas: number) {
    setPranesimas("");
    setVertinimoKlaida("");
    try {
      const atsakas = await api(`/atsakymai/${id_atsakymas}/ivertinimas`, "POST", { ivertinimas: Number(balai[id_atsakymas]) });
      setPranesimas(`${atsakas.pranesimas}. Bendras balas: ${atsakas.bendras_ivertinimas}`);
      perkrauti();
    } catch (e) {
      setVertinimoKlaida((e as Error).message);
    }
  }

  return (
    <Page
      langas="Testo rezultatų langas"
      title={`Rezultatai: ${r.testas.pavadinimas}`}
      subtitle={r.destytojoVaizdas ? `Visų kurso studentų bandymai (${r.bandymai.length})` : undefined}
      actions={r.bandymai.length > 1 && (
        <Select value={r.pasirinktasId} onChange={(e) => setBandymoId(e.target.value)} className="w-72">
          {r.bandymai.map((b: any) => (
            <option key={b.id_testo_bandymas} value={b.id_testo_bandymas}>
              {r.destytojoVaizdas ? `${b.studentas} – ` : ""}Bandymas {b.nr} ({b.bendras_ivertinimas} t.){b.laukiaVertinimo ? " – laukia vertinimo" : ""}
            </option>
          ))}
        </Select>
      )}
    >
      <Pranesimas klaida={vertinimoKlaida} sekme={pranesimas} />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-6 pt-5">
          <div>
            <div className="text-sm text-muted-foreground">{r.destytojoVaizdas ? pasirinktas.studentas : "Bendras balas"}</div>
            <div className="text-3xl font-semibold">{pasirinktas.bendras_ivertinimas} / {r.maksimalus}</div>
          </div>
          <div className="min-w-48 flex-1"><Progress value={(pasirinktas.bendras_ivertinimas / r.maksimalus) * 100} /></div>
          <div className="space-y-1 text-right">
            <Badge variant={pasirinktas.busena === "Baigtas" ? "success" : "warning"}>{pasirinktas.busena}</Badge>
            {pasirinktas.laukiaVertinimo && <div><Badge variant="warning">Laukia dėstytojo vertinimo</Badge></div>}
            <div className="text-xs text-muted-foreground">{data(pasirinktas.pabaigos_laikas)}</div>
          </div>
        </CardContent>
      </Card>

      {r.klausimai.map((k: any, nr: number) => {
        // Ženklas: pilnas balas – žalias, dalinis – geltonas, laukia vertinimo – laikrodis, 0 – raudonas
        let zenklas = <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />;
        if (k.laukiaVertinimo) zenklas = <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />;
        else if (k.ivertinimas === k.maksimalus_ivertinimas) zenklas = <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />;
        else if (k.ivertinimas > 0) zenklas = <CircleDot className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />;
        return (
          <Card key={k.id_klausimas}>
            <CardContent className="space-y-2 pt-5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">{zenklas}<b>{nr + 1}. {k.tekstas}</b></div>
                <Badge variant="outline">{k.laukiaVertinimo ? "?" : k.ivertinimas} / {k.maksimalus_ivertinimas}</Badge>
              </div>

              {k.tipas === 1 && (
                <ul className="space-y-1 pl-6">
                  {k.variantai.map((v: any, i: number) => (
                    <li key={i} className={v.teisingas ? "font-medium text-emerald-700" : v.pasirinktas ? "text-red-700 line-through" : ""}>
                      {v.pasirinktas ? "● " : "○ "}{v.tekstas}{v.teisingas ? " ✓" : ""}
                    </li>
                  ))}
                </ul>
              )}

              {k.tipas === 2 && (
                <>
                  <p className="pl-6"><span className="text-muted-foreground">Atsakymas: </span>{k.irasytas_atsakymas ?? "–"}</p>
                  {r.destytojoVaizdas && k.teisingas_atsakymas && (
                    <p className="pl-6"><span className="text-muted-foreground">Pavyzdinis atsakymas: </span>{k.teisingas_atsakymas}</p>
                  )}
                  {k.laukiaVertinimo && !r.destytojoVaizdas && (
                    <p className="pl-6 text-amber-700">DI buvo nepasiekiamas – atsakymą įvertins dėstytojas.</p>
                  )}
                  {k.di_komentaras && (
                    <div className="flex gap-2 rounded-md bg-sky-50 p-3 text-sky-900">
                      <Bot className="h-4 w-4 shrink-0" />
                      <div><b>Paaiškinimas: </b>{k.di_komentaras}</div>
                    </div>
                  )}
                  {r.destytojoVaizdas && k.id_atsakymas && (
                    <div className="flex items-center gap-2 pl-6">
                      <Input
                        className="w-24"
                        type="number"
                        min={0}
                        max={k.maksimalus_ivertinimas}
                        placeholder="Balas"
                        value={balai[k.id_atsakymas] ?? ""}
                        onChange={(e) => setBalai({ ...balai, [k.id_atsakymas]: e.target.value })}
                      />
                      <Button size="sm" variant={k.laukiaVertinimo ? "default" : "outline"} disabled={!balai[k.id_atsakymas]} onClick={() => ivertinti(k.id_atsakymas)}>
                        <Save /> {k.laukiaVertinimo ? "Įvertinti" : "Pakeisti balą"}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        );
      })}
    </Page>
  );
}
