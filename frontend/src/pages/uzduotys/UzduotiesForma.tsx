// Užduoties forma (naudojama Užduoties kūrimo ir Užduoties redagavimo languose).

import { useState } from "react";
import { Save } from "lucide-react";
import { Field, Pranesimas } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface UzduotiesDuomenys {
  pavadinimas: string;
  aprasymas: string;
  atidarymo_data: string;
  uzdarymo_data: string;
  maksimalus_ivertinimas: number;
}

interface Props {
  uzduotis?: UzduotiesDuomenys; // jei perduota – redaguojama esama užduotis
  issaugoti: (duomenys: UzduotiesDuomenys) => Promise<void>;
}

function diena(poslinkis: number) {
  return new Date(Date.now() + poslinkis * 86400000).toISOString().slice(0, 10);
}

export function UzduotiesForma({ uzduotis, issaugoti }: Props) {
  const [pavadinimas, setPavadinimas] = useState(uzduotis?.pavadinimas ?? "");
  const [aprasymas, setAprasymas] = useState(uzduotis?.aprasymas ?? "");
  const [atidarymoData, setAtidarymoData] = useState(uzduotis?.atidarymo_data ?? diena(0));
  const [uzdarymoData, setUzdarymoData] = useState(uzduotis?.uzdarymo_data ?? diena(14));
  const [balas, setBalas] = useState(uzduotis?.maksimalus_ivertinimas ?? 10);
  const [klaida, setKlaida] = useState("");

  async function pateikti() {
    setKlaida("");
    try {
      await issaugoti({ pavadinimas, aprasymas, atidarymo_data: atidarymoData, uzdarymo_data: uzdarymoData, maksimalus_ivertinimas: balas });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <Card className="max-w-2xl">
      <CardContent className="grid gap-4 pt-5 sm:grid-cols-3">
        <div className="sm:col-span-3"><Pranesimas klaida={klaida} /></div>
        <div className="sm:col-span-3">
          <Field label="Pavadinimas"><Input value={pavadinimas} onChange={(e) => setPavadinimas(e.target.value)} /></Field>
        </div>
        <div className="sm:col-span-3">
          <Field label="Aprašymas" hint="Iki 255 simbolių"><Textarea maxLength={255} value={aprasymas} onChange={(e) => setAprasymas(e.target.value)} /></Field>
        </div>
        <Field label="Atidarymo data"><Input type="date" value={atidarymoData} onChange={(e) => setAtidarymoData(e.target.value)} /></Field>
        <Field label="Terminas"><Input type="date" value={uzdarymoData} onChange={(e) => setUzdarymoData(e.target.value)} /></Field>
        <Field label="Maksimalus balas"><Input type="number" min={1} value={balas} onChange={(e) => setBalas(Number(e.target.value))} /></Field>
        <Button className="sm:col-span-3 sm:w-fit" onClick={pateikti}><Save /> Išsaugoti</Button>
      </CardContent>
    </Card>
  );
}
