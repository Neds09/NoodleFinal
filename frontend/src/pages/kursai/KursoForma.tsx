// Kurso duomenų forma (naudojama Kurso kūrimo ir Kurso redagavimo languose).

import { useState } from "react";
import { Save } from "lucide-react";
import { Field, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { useDuomenys } from "@/lib/naudok";
import { PomegiuPasirinkimas } from "@/pages/bendri/PomegiuPasirinkimas";

export interface KursoDuomenys {
  pavadinimas: string;
  aprasymas: string;
  reikalavimai: number[]; // kursai, kuriuos reikia būti baigus
  sudetingumo_lygis: number;
  kategorijos: number[];
  uzsiemimai?: string[];
}

interface Props {
  pradiniai?: KursoDuomenys; // jei perduoti – redaguojamas esamas kursas
  issaugoti: (duomenys: KursoDuomenys) => Promise<void>;
}

export function KursoForma({ pradiniai, issaugoti }: Props) {
  const { duomenys: zinynai } = useDuomenys("/zinynai");
  const redaguojama = pradiniai !== undefined;

  const [pavadinimas, setPavadinimas] = useState(pradiniai?.pavadinimas ?? "");
  const [aprasymas, setAprasymas] = useState(pradiniai?.aprasymas ?? "");
  const [reikalavimai, setReikalavimai] = useState<number[]>(pradiniai?.reikalavimai ?? []);
  const [lygis, setLygis] = useState(pradiniai?.sudetingumo_lygis ?? 1);
  const [kategorijos, setKategorijos] = useState<number[]>(pradiniai?.kategorijos ?? []);
  // Kuriant kursą užsiėmimų pavadinimai įvedami po vieną eilutėje
  const [uzsiemimai, setUzsiemimai] = useState("Įvadas");
  const [klaida, setKlaida] = useState("");

  async function pateikti() {
    setKlaida("");
    try {
      await issaugoti({
        pavadinimas, aprasymas, reikalavimai, sudetingumo_lygis: lygis, kategorijos,
        uzsiemimai: redaguojama ? undefined : uzsiemimai.split("\n").map((e) => e.trim()).filter(Boolean),
      });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardContent className="grid gap-4 pt-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><Pranesimas klaida={klaida} /></div>
        <div className="sm:col-span-2">
          <Field label="Pavadinimas"><Input value={pavadinimas} onChange={(e) => setPavadinimas(e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Aprašas" hint="Bent 10 simbolių"><Textarea value={aprasymas} onChange={(e) => setAprasymas(e.target.value)} /></Field>
        </div>
        <Field label="Sudėtingumo lygis">
          <Select value={lygis} onChange={(e) => setLygis(Number(e.target.value))}>
            {zinynai?.sudetingumoLygiai.map((s: any) => <option key={s.id_sudetingumo_lygis} value={s.id_sudetingumo_lygis}>{s.name}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Reikalavimai" hint="Kursai, kuriuos studentas turi būti baigęs prieš registruodamasis">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {zinynai?.kursai.map((k: any) => (
                <label key={k.id_kursas} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={reikalavimai.includes(k.id_kursas)}
                    onChange={() => setReikalavimai(reikalavimai.includes(k.id_kursas) ? reikalavimai.filter((r) => r !== k.id_kursas) : [...reikalavimai, k.id_kursas])}
                  />
                  {k.pavadinimas}
                </label>
              ))}
            </div>
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Kategorijos"><PomegiuPasirinkimas pasirinktos={kategorijos} onChange={setKategorijos} /></Field>
        </div>
        {!redaguojama && (
          <div className="sm:col-span-2">
            <Field label="Užsiėmimai" hint="Po vieną pavadinimą eilutėje. Vėliau galėsite pridėti daugiau.">
              <Textarea rows={4} value={uzsiemimai} onChange={(e) => setUzsiemimai(e.target.value)} />
            </Field>
          </div>
        )}
        <Button className="sm:col-span-2" onClick={pateikti}>
          <Save /> {redaguojama ? "Išsaugoti pakeitimus" : "Sukurti ir pateikti patvirtinimui"}
        </Button>
      </CardContent>
    </Card>
  );
}
