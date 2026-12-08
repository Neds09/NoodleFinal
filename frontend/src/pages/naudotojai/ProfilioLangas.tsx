// Langas: Profilio langas
// Panaudojimo atvejis: Peržiūrėti profilį (savo arba kito naudotojo – tada el. paštas ir telefonas paslepiami)
// Navigacija: → Profilio redagavimo langas (tik savo profilyje)

import { Link, useParams } from "react-router-dom";
import { Award, Download, FileBadge, Pencil, UserRound } from "lucide-react";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { atsisiusti, data } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { usePrisijungimas } from "@/lib/prisijungimas";

export function ProfilioLangas() {
  return (
    <TikRolems min="Studentas">
      <Profilis />
    </TikRolems>
  );
}

// Profilio nuotrauka (jei neįkelta – piktograma)
export function Nuotrauka({ id, turi, dydis = 72 }: { id: number; turi: boolean; dydis?: number }) {
  if (!turi) {
    return <span className="grid place-items-center rounded-full bg-muted text-muted-foreground" style={{ width: dydis, height: dydis }}><UserRound /></span>;
  }
  return <img src={`/api/naudotojai/${id}/nuotrauka?v=${Date.now()}`} alt="" className="rounded-full object-cover" style={{ width: dydis, height: dydis }} />;
}

function Profilis() {
  const params = useParams();
  const { naudotojas } = usePrisijungimas();
  const id = params.id ?? String(naudotojas?.id);
  const { duomenys: p, klaida } = useDuomenys(`/naudotojai/${id}/profilis`);
  if (!p) return <Kraunama klaida={klaida} />;

  return (
    <Page
      langas="Profilio langas"
      title={`${p.vardas} ${p.pavarde}`}
      subtitle={p.role}
      actions={p.savas && <Button asChild><Link to="/profilis/redaguoti"><Pencil /> Redaguoti profilį</Link></Button>}
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-4 space-y-0">
            <Nuotrauka id={p.id_naudotojas} turi={p.turiNuotrauka} />
            <CardTitle className="text-base">Informacija</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {/* Kito naudotojo el. paštas ir telefonas nerodomi */}
            {p.savas && <div><span className="text-muted-foreground">El. paštas: </span>{p.elektroninis_pastas}</div>}
            {p.savas && <div><span className="text-muted-foreground">Telefonas: </span>{p.telefono_numeris ?? "–"}</div>}
            {!p.savas && <div className="text-xs text-muted-foreground">Kontaktiniai duomenys paslėpti.</div>}
            <div><span className="text-muted-foreground">Registruotas: </span>{data(p.registracijos_data)}</div>
            {p.pareigos && <div><span className="text-muted-foreground">Pareigos: </span>{p.pareigos}</div>}
            {p.pazangos_taskai !== undefined && <div><span className="text-muted-foreground">Pažangos taškai: </span><b>{p.pazangos_taskai} XP</b></div>}
            {p.pomegiai && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">Pomėgiai: </span>
                {p.pomegiai.length === 0 && "–"}
                {p.pomegiai.map((k: any) => <Badge key={k.id_kategorija} variant="secondary">{k.pavadinimas}</Badge>)}
              </div>
            )}
          </CardContent>
        </Card>

        {p.kursai && (
          <Card>
            <CardHeader><CardTitle className="text-base">Dėstomi kursai</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-sm">
              {p.kursai.length === 0 && <p className="text-muted-foreground">Paskelbtų kursų nėra.</p>}
              {p.kursai.map((k: any) => <Link key={k.id_kursas} to={`/kursai/${k.id_kursas}`} className="block hover:underline">{k.pavadinimas}</Link>)}
            </CardContent>
          </Card>
        )}

        {p.apdovanojimai && (
          <Card>
            <CardHeader><CardTitle className="text-base">Pasiekimai</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {p.apdovanojimai.length === 0 && p.sertifikatai.length === 0 && <p className="text-muted-foreground">Pasiekimų dar nėra.</p>}
              {p.apdovanojimai.map((a: any) => (
                <div key={a.id_gautas_apdovanojimas} className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" /> {a.apdovanojimas.pavadinimas}
                  <span className="text-xs text-muted-foreground">({data(a.suteikimo_data)})</span>
                </div>
              ))}
              {p.sertifikatai.map((s: any) => (
                <div key={s.id_sertifikatas} className="flex flex-wrap items-center gap-2">
                  <FileBadge className="h-4 w-4 text-primary" /> {s.kursas.pavadinimas}
                  {s.unikalus_kodas && <span className="font-mono text-xs">{s.unikalus_kodas}</span>}
                  {p.savas && (
                    <Button size="sm" variant="outline" onClick={() => atsisiusti(`/sertifikatai/${s.unikalus_kodas}/pdf`, `sertifikatas-${s.unikalus_kodas}.pdf`)}>
                      <Download /> PDF
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </Page>
  );
}
