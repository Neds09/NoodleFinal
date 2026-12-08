// Langas: Lyderių lentelės langas
// Panaudojimo atvejis: Peržiūrėti lyderių lentelę (kurso – pagal šiame kurse surinktus XP, ir visos platformos)
// Navigacija: → Profilio langas (paspaudus studento vardą; kito naudotojo kontaktiniai duomenys paslėpti)

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { Field, Kraunama, Page, TikRolems } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDuomenys } from "@/lib/naudok";

export function LyderiuLentelesLangas() {
  return (
    <TikRolems min="Studentas">
      <Lyderiai />
    </TikRolems>
  );
}

function Lyderiai() {
  const [kursas, setKursas] = useState("");
  const { duomenys, klaida } = useDuomenys(`/lyderiai${kursas ? `?kursas=${kursas}` : ""}`);
  // Neužsiregistravus į jokį kursą rodoma platformos lentelė
  useEffect(() => {
    if (klaida && !kursas) setKursas("platforma");
  }, [klaida, kursas]);
  if (!duomenys) return <Kraunama klaida={klaida} />;

  // Jei studentas nepateko į 10-uką, jo eilutė rodoma lentelės apačioje
  const eilutes = [...duomenys.lyderiai];
  if (duomenys.manoVieta && duomenys.manoVieta.vieta > 10) eilutes.push(duomenys.manoVieta);

  return (
    <Page
      langas="Lyderių lentelės langas"
      title="Lyderių lentelė"
      subtitle={duomenys.tipas === "platforma" ? "10 daugiausiai XP surinkusių platformos studentų" : "10 daugiausiai XP šiame kurse surinkusių studentų"}
    >
      <div className="max-w-sm">
        <Field label="Lentelė">
          <Select value={duomenys.tipas === "platforma" ? "platforma" : duomenys.kursas.id_kursas} onChange={(e) => setKursas(e.target.value)}>
            {duomenys.manoKursai.map((k: any) => <option key={k.id_kursas} value={k.id_kursas}>Kursas: {k.pavadinimas}</option>)}
            <option value="platforma">Visa platforma</option>
          </Select>
        </Field>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Vieta</TableHead>
              <TableHead>Studentas</TableHead>
              <TableHead className="text-right">XP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eilutes.map((l: any) => (
              <TableRow key={l.id} className={l.as ? "bg-primary/10 font-medium" : ""}>
                <TableCell>
                  {l.vieta <= 3 ? <Trophy className={`inline h-4 w-4 ${["text-amber-500", "text-slate-400", "text-orange-700"][l.vieta - 1]}`} /> : null} {l.vieta}
                </TableCell>
                <TableCell>
                  <Link to={l.as ? "/profilis" : `/naudotojai/${l.id}`} className="hover:underline">{l.vardas}</Link>{l.as ? " (jūs)" : ""}
                </TableCell>
                <TableCell className="text-right">{l.xp}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Page>
  );
}
