// Testo forma (naudojama Testo kūrimo ir Testo redagavimo languose).
// Klausimų rūšys: vieno pasirinkimo, kelių pasirinkimų, tiesa / netiesa (visos – uždarojo tipo, Klausimo tipas
// „Uždaras“) ir atvirasis (Klausimo tipas „Atviras“, vertina DI pagal pavyzdinį atsakymą).
// Uždarojo klausimo variantai įvedami po vieną eilutėje, teisingi nurodomi numeriais (pvz. „1, 3“).

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { Field, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";

const UZDARAS = 1;
const ATVIRAS = 2;

// Klausimo rūšis formoje
type Rusis = "vienas" | "keli" | "tiesa" | "atviras";

// Klausimas taip, kaip jis rodomas formoje
interface KlausimoForma {
  tekstas: string;
  rusis: Rusis;
  balas: number;
  variantai: string; // kiekvienas variantas atskiroje eilutėje
  teisingi: string; // teisingų variantų numeriai, pvz. „2“ arba „1, 3“
  pavyzdinisAtsakymas: string; // atvirojo tipo klausimams
}

function tuscias(): KlausimoForma {
  return { tekstas: "", rusis: "vienas", balas: 1, variantai: "", teisingi: "1", pavyzdinisAtsakymas: "" };
}

// Testas taip, kaip jį grąžina serveris
export interface TestoDuomenys {
  pavadinimas: string;
  aprasymas: string | null;
  atidarymo_data: string;
  uzdarymo_data: string;
  laiko_limitas: number;
  bandymu_kiekis: number;
  klausimai: {
    tekstas: string; tipas: number; maksimalus_ivertinimas: number; teisingas_atsakymas: string | null;
    variantai: { tekstas: string; teisingas: boolean }[];
  }[];
}

interface Props {
  testas?: TestoDuomenys; // jei perduotas – redaguojamas esamas testas
  issaugoti: (duomenys: unknown) => Promise<void>;
}

function siandien(poslinkis = 0) {
  return new Date(Date.now() + poslinkis * 86400000).toISOString().slice(0, 10);
}

export function TestoForma({ testas, issaugoti }: Props) {
  const [pavadinimas, setPavadinimas] = useState(testas?.pavadinimas ?? "");
  const [aprasymas, setAprasymas] = useState(testas?.aprasymas ?? "");
  const [atidarymoData, setAtidarymoData] = useState(testas?.atidarymo_data ?? siandien());
  const [uzdarymoData, setUzdarymoData] = useState(testas?.uzdarymo_data ?? siandien(14));
  const [laikoLimitas, setLaikoLimitas] = useState(testas?.laiko_limitas ?? 20);
  const [bandymuKiekis, setBandymuKiekis] = useState(testas?.bandymu_kiekis ?? 1);
  const [klaida, setKlaida] = useState("");

  // Esamo testo klausimai paverčiami formos klausimais
  // Rūšis atkuriama iš DB duomenų: atviras / tiesa-netiesa / kelių / vieno pasirinkimo
  function rusisIs(k: TestoDuomenys["klausimai"][number]): Rusis {
    if (k.tipas === ATVIRAS) return "atviras";
    if (k.variantai.length === 2 && k.variantai[0].tekstas === "Tiesa" && k.variantai[1].tekstas === "Netiesa") return "tiesa";
    return k.variantai.filter((v) => v.teisingas).length > 1 ? "keli" : "vienas";
  }

  const pradiniai: KlausimoForma[] = (testas?.klausimai ?? []).map((k) => ({
    tekstas: k.tekstas,
    rusis: rusisIs(k),
    balas: k.maksimalus_ivertinimas,
    variantai: k.variantai.map((v) => v.tekstas).join("\n"),
    teisingi: k.variantai.map((v, i) => (v.teisingas ? i + 1 : 0)).filter((nr) => nr > 0).join(", "),
    pavyzdinisAtsakymas: k.teisingas_atsakymas ?? "",
  }));
  const [klausimai, setKlausimai] = useState<KlausimoForma[]>(pradiniai.length ? pradiniai : [tuscias()]);

  function pakeistiKlausima(nr: number, pakeitimai: Partial<KlausimoForma>) {
    const nauji = [...klausimai];
    nauji[nr] = { ...nauji[nr], ...pakeitimai };
    setKlausimai(nauji);
  }

  async function pateikti() {
    setKlaida("");
    // Formos klausimai paverčiami į formatą, kurio tikisi Testų valdiklis
    const klausimaiServeriui = [];
    for (const [nr, k] of klausimai.entries()) {
      const teisinguNr = k.teisingi.split(/[ ,;]+/).filter(Boolean).map(Number);
      let variantai = k.variantai.split("\n").map((v) => v.trim()).filter(Boolean);
      if (k.rusis === "tiesa") variantai = ["Tiesa", "Netiesa"];
      if (k.rusis === "vienas" && teisinguNr.length !== 1) return setKlaida(`${nr + 1} klausimas: vieno pasirinkimo klausime nurodykite vieną teisingą variantą`);
      if (k.rusis === "keli" && teisinguNr.length < 2) return setKlaida(`${nr + 1} klausimas: kelių pasirinkimų klausime nurodykite bent du teisingus variantus`);
      klausimaiServeriui.push({
        tekstas: k.tekstas,
        tipas: k.rusis === "atviras" ? ATVIRAS : UZDARAS,
        maksimalus_ivertinimas: k.balas,
        teisingas_atsakymas: k.rusis === "atviras" ? k.pavyzdinisAtsakymas : undefined,
        variantai: k.rusis === "atviras" ? [] : variantai.map((tekstas, i) => ({ tekstas, teisingas: teisinguNr.includes(i + 1) })),
      });
    }
    try {
      await issaugoti({
        pavadinimas, aprasymas, atidarymo_data: atidarymoData, uzdarymo_data: uzdarymoData,
        laiko_limitas: laikoLimitas, bandymu_kiekis: bandymuKiekis, klausimai: klausimaiServeriui,
      });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-base">Testo nustatymai</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <Field label="Pavadinimas"><Input value={pavadinimas} onChange={(e) => setPavadinimas(e.target.value)} /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Aprašymas"><Input value={aprasymas} onChange={(e) => setAprasymas(e.target.value)} /></Field>
          </div>
          <Field label="Atidarymo data"><Input type="date" value={atidarymoData} onChange={(e) => setAtidarymoData(e.target.value)} /></Field>
          <Field label="Uždarymo data"><Input type="date" value={uzdarymoData} onChange={(e) => setUzdarymoData(e.target.value)} /></Field>
          <Field label="Laiko limitas (min.)"><Input type="number" min={1} value={laikoLimitas} onChange={(e) => setLaikoLimitas(Number(e.target.value))} /></Field>
          <Field label="Bandymų skaičius"><Input type="number" min={1} value={bandymuKiekis} onChange={(e) => setBandymuKiekis(Number(e.target.value))} /></Field>
        </CardContent>
      </Card>

      {klausimai.map((k, nr) => (
        <Card key={nr}>
          <CardContent className="grid gap-3 pt-5 sm:grid-cols-6">
            <div className="sm:col-span-4">
              <Field label={`${nr + 1} klausimas`}>
                <Input value={k.tekstas} onChange={(e) => pakeistiKlausima(nr, { tekstas: e.target.value })} />
              </Field>
            </div>
            <Field label="Rūšis">
              <Select value={k.rusis} onChange={(e) => pakeistiKlausima(nr, { rusis: e.target.value as Rusis })}>
                <option value="vienas">Vieno pasirinkimo</option>
                <option value="keli">Kelių pasirinkimų</option>
                <option value="tiesa">Tiesa / netiesa</option>
                <option value="atviras">Atvirasis</option>
              </Select>
            </Field>
            <Field label="Balas">
              <Input type="number" min={1} value={k.balas} onChange={(e) => pakeistiKlausima(nr, { balas: Number(e.target.value) })} />
            </Field>

            {(k.rusis === "vienas" || k.rusis === "keli") && (
              <>
                <div className="sm:col-span-5">
                  <Field label="Atsakymo variantai (po vieną eilutėje)">
                    <Textarea rows={4} value={k.variantai} onChange={(e) => pakeistiKlausima(nr, { variantai: e.target.value })} />
                  </Field>
                </div>
                <Field label="Teisingų Nr." hint="pvz. 2 arba 1, 3">
                  <Input value={k.teisingi} onChange={(e) => pakeistiKlausima(nr, { teisingi: e.target.value })} />
                </Field>
              </>
            )}

            {k.rusis === "tiesa" && (
              <div className="sm:col-span-6">
                <Field label="Teisingas atsakymas">
                  <Select value={k.teisingi === "2" ? "2" : "1"} onChange={(e) => pakeistiKlausima(nr, { teisingi: e.target.value })}>
                    <option value="1">Tiesa</option>
                    <option value="2">Netiesa</option>
                  </Select>
                </Field>
              </div>
            )}

            {k.rusis === "atviras" && (
              <div className="sm:col-span-6">
                <Field label="Pavyzdinis atsakymas" hint="Pagal jį DI vertina studento atsakymą.">
                  <Textarea value={k.pavyzdinisAtsakymas} onChange={(e) => pakeistiKlausima(nr, { pavyzdinisAtsakymas: e.target.value })} />
                </Field>
              </div>
            )}

            {klausimai.length > 1 && (
              <div className="sm:col-span-6">
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setKlausimai(klausimai.filter((_, i) => i !== nr))}>
                  <Trash2 /> Pašalinti klausimą
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <Pranesimas klaida={klaida} />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setKlausimai([...klausimai, tuscias()])}><Plus /> Pridėti klausimą</Button>
        <Button onClick={pateikti}><Save /> Išsaugoti testą</Button>
      </div>
    </div>
  );
}
