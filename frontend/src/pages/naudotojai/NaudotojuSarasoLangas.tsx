// Langas: Naudotojų sąrašo langas
// Panaudojimo atvejis: Šalinti profilį (taip pat studento patvirtinimas dėstytoju)
// Navigacija: → Šalinimo patvirtinimo langas (dialogas)

import { useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, Trash2 } from "lucide-react";
import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SalinimoPatvirtinimoLangas } from "@/pages/bendri/SalinimoPatvirtinimoLangas";
import { api, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

interface Naudotojas {
  id_naudotojas: number;
  vardas: string;
  pavarde: string;
  elektroninis_pastas: string;
  registracijos_data: string;
  role: string;
  aktyviuKursu: number;
}

export function NaudotojuSarasoLangas() {
  return (
    <TikRolems min="Administratorius">
      <Sarasas />
    </TikRolems>
  );
}

function Sarasas() {
  const { duomenys: naudotojai, klaida: krovimoKlaida, perkrauti } = useDuomenys<Naudotojas[]>("/naudotojai");
  const [salinamas, setSalinamas] = useState<Naudotojas | null>(null);
  const [pranesimas, setPranesimas] = useState("");

  const [klaida, setKlaida] = useState("");

  async function patvirtintiDestytoju(n: Naudotojas) {
    setKlaida("");
    setPranesimas("");
    try {
      const atsakas = await api(`/naudotojai/${n.id_naudotojas}/destytojas`, "POST");
      setPranesimas(atsakas.pranesimas);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function pasalintiNaudotoja() {
    if (!salinamas) return;
    const atsakas = await api(`/naudotojai/${salinamas.id_naudotojas}`, "DELETE");
    setPranesimas(atsakas.pranesimas);
    perkrauti();
  }

  if (!naudotojai) return <Kraunama klaida={krovimoKlaida} />;

  return (
    <Page langas="Naudotojų sąrašo langas" title="Naudotojai" subtitle={`Iš viso: ${naudotojai.length}`}>
      <Pranesimas klaida={klaida} sekme={pranesimas} />
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vardas</TableHead>
              <TableHead>El. paštas</TableHead>
              <TableHead>Rolė</TableHead>
              <TableHead>Registruotas</TableHead>
              <TableHead className="text-right">Veiksmai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {naudotojai.map((n) => (
              <TableRow key={n.id_naudotojas}>
                <TableCell className="font-medium">
                  {n.role === "Neaktyvi paskyra" ? `${n.vardas} ${n.pavarde}` : <Link to={`/naudotojai/${n.id_naudotojas}`} className="hover:underline">{n.vardas} {n.pavarde}</Link>}
                </TableCell>
                <TableCell>{n.elektroninis_pastas}</TableCell>
                <TableCell><Badge variant={n.role === "Neaktyvi paskyra" ? "outline" : "secondary"}>{n.role}</Badge></TableCell>
                <TableCell>{data(n.registracijos_data)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    {n.role === "Studentas" && (
                      <Button size="sm" variant="outline" onClick={() => patvirtintiDestytoju(n)}><GraduationCap /> Patvirtinti dėstytoju</Button>
                    )}
                    <Button size="sm" variant="outline" disabled={n.role === "Administratorius"} onClick={() => setSalinamas(n)}>
                      <Trash2 /> Šalinti
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <SalinimoPatvirtinimoLangas
        atidarytas={salinamas !== null}
        uzdaryti={() => setSalinamas(null)}
        kaSalinama={`naudotojo paskyra „${salinamas?.vardas} ${salinamas?.pavarde}“`}
        ispejimas={
          (salinamas?.aktyviuKursu ? `Dėstytojo kursai (${salinamas.aktyviuKursu}) bus archyvuoti. ` : "") +
          "Paskyra bus pašalinta, asmens duomenys nuasmeninti, naudotojui išsiųstas pranešimas el. paštu."
        }
        patvirtinti={pasalintiNaudotoja}
      />
    </Page>
  );
}
