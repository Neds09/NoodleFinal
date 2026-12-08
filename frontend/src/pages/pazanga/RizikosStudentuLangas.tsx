// Langas: Rizikos studentų langas
// Panaudojimo atvejis: Nustatyti rizikos studentus
// Navigacija: išeinančių jungčių nėra

import { useState } from "react";
import { Mail } from "lucide-react";
import { Field, Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

export function RizikosStudentuLangas() {
  return (
    <TikRolems min="Administratorius">
      <Rizika />
    </TikRolems>
  );
}

function Rizika() {
  const { duomenys: kursai } = useDuomenys<any[]>("/kursai");
  const [kursas, setKursas] = useState("");
  const kursoId = kursas || (kursai?.[0]?.id_kursas ?? "");
  const { duomenys, klaida: krovimoKlaida } = useDuomenys(kursoId ? `/rizika?kursas=${kursoId}` : null);
  const [pazymeti, setPazymeti] = useState<number[]>([]);
  const [pranesimas, setPranesimas] = useState("");
  const [klaida, setKlaida] = useState("");

  function pakeistiKursa(naujas: string) {
    setKursas(naujas);
    setPazymeti([]);
    setPranesimas("");
  }

  function perjungti(id: number) {
    setPazymeti(pazymeti.includes(id) ? pazymeti.filter((p) => p !== id) : [...pazymeti, id]);
  }

  async function ispeti() {
    setKlaida("");
    try {
      const atsakas = await api("/rizika/ispejimai", "POST", { dalyviai: pazymeti });
      setPranesimas(atsakas.pranesimas);
      setPazymeti([]);
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <Page
      langas="Rizikos studentų langas"
      title="Rizikos studentai"
      subtitle="Rizikos balas (0–100) skaičiuojamas pagal aktyvumą (prisijungimus), pažangos tempą, rezultatus ir praleistus terminus. Rodomi studentai, kurių balas ne mažesnis nei 50."
      actions={<Button onClick={ispeti} disabled={pazymeti.length === 0}><Mail /> Įspėti pažymėtus ({pazymeti.length})</Button>}
    >
      <div className="max-w-sm">
        <Field label="Kursas">
          <Select value={kursoId} onChange={(e) => pakeistiKursa(e.target.value)}>
            {kursai?.map((k) => <option key={k.id_kursas} value={k.id_kursas}>{k.pavadinimas}</option>)}
          </Select>
        </Field>
      </div>
      <Pranesimas klaida={klaida} sekme={pranesimas} />

      {!duomenys ? <Kraunama klaida={krovimoKlaida} /> : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Studentas</TableHead>
                <TableHead>Rizikos balas</TableHead>
                <TableHead>Priežastys</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {duomenys.dalyviai.length === 0 && (
                <TableRow><TableCell colSpan={4} className="text-muted-foreground">Rizikos studentų nėra (įvertinta studentų: {duomenys.ivertintaStudentu}).</TableCell></TableRow>
              )}
              {duomenys.dalyviai.map((d: any) => (
                <TableRow key={d.id_dalyvis}>
                  <TableCell><input type="checkbox" checked={pazymeti.includes(d.id_dalyvis)} onChange={() => perjungti(d.id_dalyvis)} /></TableCell>
                  <TableCell className="font-medium">{d.studentas}</TableCell>
                  <TableCell><Badge variant="destructive">{d.rizikos_lygis}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{d.priezastis}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </Page>
  );
}
