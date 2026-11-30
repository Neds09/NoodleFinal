// Langas: Kursų sąrašo langas
// Panaudojimo atvejis: Peržiūrėti kursą
// Navigacija: → Filtravimo langas (dialogas), → Kurso aprašo langas

import { useState } from "react";
import { Filter, Search, X } from "lucide-react";
import { Kraunama, Page } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDuomenys } from "@/lib/naudok";
import { KursoKortele, type KursoKortelesDuomenys } from "./KursoKortele";
import { FiltravimoLangas, type Filtras } from "./FiltravimoLangas";

export function KursuSarasoLangas() {
  const [paieska, setPaieska] = useState("");
  const [filtras, setFiltras] = useState<Filtras>({ kategorija: "", sudetingumas: "" });
  const [filtrasAtidarytas, setFiltrasAtidarytas] = useState(false);

  // Filtravimą atlieka serveris (Kursų valdiklis)
  const parametrai = new URLSearchParams({ paieska, kategorija: filtras.kategorija, sudetingumas: filtras.sudetingumas });
  const { duomenys: kursai, klaida } = useDuomenys<KursoKortelesDuomenys[]>(`/kursai?${parametrai}`);
  const filtruojama = filtras.kategorija !== "" || filtras.sudetingumas !== "";

  return (
    <Page langas="Kursų sąrašo langas" title="Kursų katalogas" subtitle="Visi paskelbti kursai">
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Ieškoti kursų..." value={paieska} onChange={(e) => setPaieska(e.target.value)} />
        </div>
        <Button variant="outline" onClick={() => setFiltrasAtidarytas(true)}><Filter /> Filtruoti</Button>
        {filtruojama && (
          <Button variant="ghost" onClick={() => setFiltras({ kategorija: "", sudetingumas: "" })}><X /> Išvalyti filtrą</Button>
        )}
      </div>

      {!kursai ? <Kraunama klaida={klaida} /> : (
        <>
          {kursai.length === 0 && <p className="text-sm text-muted-foreground">Pagal pasirinktus kriterijus kursų nerasta.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kursai.map((k) => <KursoKortele key={k.id_kursas} kursas={k} />)}
          </div>
        </>
      )}

      {filtrasAtidarytas && (
        <FiltravimoLangas atidarytas uzdaryti={() => setFiltrasAtidarytas(false)} pradinisFiltras={filtras} taikyti={setFiltras} />
      )}
    </Page>
  );
}
