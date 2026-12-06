// Langas: Kurso užsiėmimų sąrašo langas
// Tai testų ir užduočių „centras“: studentas čia patenka per Kurso aprašo langą, dėstytojas – per Mano kursų sąrašą.
// Panaudojimo atvejai: Įkelti mokomąją medžiagą, Sukurti / Redaguoti / Šalinti / Spręsti testą, Peržiūrėti testo įvertinimą,
//                      Sukurti / Redaguoti / Šalinti / Pateikti / Įvertinti užduotį
// Navigacija: → Medžiagos įkėlimo (pasirinkto užsiėmimo), Testo kūrimo, Testo redagavimo, Testo, Testo rezultatų, Užduoties, Užduoties kūrimo,
//               Užduoties redagavimo, Pateiktų sprendimų sąrašo langai, → Šalinimo patvirtinimo langas (dialogas)

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClipboardList, Download, Eye, FlaskConical, Pencil, Plus, Trash2, Upload, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SalinimoPatvirtinimoLangas } from "@/pages/bendri/SalinimoPatvirtinimoLangas";
import { api, atsisiusti, data, gautiRakta } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";

interface Salinimas {
  kelias: string; // API adresas, pvz. /testai/3
  pavadinimas: string;
  ispejimas?: string;
}

export function KursoUzsiemimuSarasoLangas() {
  return (
    <TikRolems min="Studentas">
      <Uzsiemimai />
    </TikRolems>
  );
}

function Uzsiemimai() {
  const { id } = useParams();
  const { duomenys, klaida: krovimoKlaida, perkrauti } = useDuomenys(`/kursai/${id}/uzsiemimai`);
  const [salinimas, setSalinimas] = useState<Salinimas | null>(null);
  const [pranesimas, setPranesimas] = useState("");
  const [klaida, setKlaida] = useState("");
  // Tekstinė medžiaga (.txt, .md) rodoma tiesiai lange
  const [tekstas, setTekstas] = useState<{ pavadinimas: string; turinys: string } | null>(null);
  const [naujoPavadinimas, setNaujoPavadinimas] = useState("");
  const navigate = useNavigate();

  if (!duomenys) return <Kraunama klaida={krovimoKlaida} />;

  // Studento vaizdas – kurso dalyviui (taip pat dėstytojui ar administratoriui, užsiregistravusiam į kursą)
  const yraStudentas = duomenys.studentoVaizdas;
  const yraSavininkas = duomenys.savininkas; // kurso dėstytojas
  const kelias = `/kursai/${id}`; // visų nuorodų pradžia

  async function patvirtintiSalinima() {
    if (!salinimas) return;
    const atsakas = await api(salinimas.kelias, "DELETE");
    setPranesimas(atsakas.pranesimas);
    perkrauti();
  }

  // PA „Redaguoti testą“: serveris patikrina, ar testas dar nespręstas; jei spręstas – klaida rodoma šiame lange
  async function redaguotiTesta(testoId: number) {
    setKlaida("");
    setPranesimas("");
    try {
      await api(`/testai/${testoId}`);
      navigate(`${kelias}/testai/${testoId}/redaguoti`);
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function pridetiUzsiemima() {
    setKlaida("");
    setPranesimas("");
    try {
      const atsakas = await api(`/kursai/${id}/uzsiemimai`, "POST", { pavadinimas: naujoPavadinimas });
      setNaujoPavadinimas("");
      setPranesimas(atsakas.pranesimas);
      perkrauti();
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function perziuretiTeksta(uzsiemimoId: number, failas: string) {
    setKlaida("");
    try {
      const atsakas = await fetch(`/api/uzsiemimai/${uzsiemimoId}/medziaga`, { headers: { Authorization: `Bearer ${gautiRakta()}` } });
      if (!atsakas.ok) throw new Error("Nepavyko atidaryti medžiagos");
      setTekstas({ pavadinimas: failas, turinys: await atsakas.text() });
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  async function atsisiustiMedziaga(uzsiemimoId: number, failas: string) {
    setKlaida("");
    try {
      await atsisiusti(`/uzsiemimai/${uzsiemimoId}/medziaga`, failas);
    } catch (e) {
      setKlaida((e as Error).message);
    }
  }

  return (
    <Page
      langas="Kurso užsiėmimų sąrašo langas"
      title={duomenys.kursas.pavadinimas}
      subtitle="Užsiėmimai, mokomoji medžiaga, testai ir užduotys."
    >
      <Pranesimas klaida={klaida} sekme={pranesimas} />

      {duomenys.uzsiemimai.map((u: any) => (
        <Card key={u.id_uzsiemimas}>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 pb-3">
            <CardTitle className="text-base">{u.eiles_numeris}. {u.pavadinimas}</CardTitle>
            {yraSavininkas && (
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="ghost" asChild><Link to={`${kelias}/medziaga?uzsiemimas=${u.id_uzsiemimas}`}><Upload /> Medžiaga</Link></Button>
                <Button size="sm" variant="ghost" asChild><Link to={`${kelias}/testai/naujas?uzsiemimas=${u.id_uzsiemimas}`}><Plus /> Testas</Link></Button>
                <Button size="sm" variant="ghost" asChild><Link to={`${kelias}/uzduotys/nauja?uzsiemimas=${u.id_uzsiemimas}`}><Plus /> Užduotis</Link></Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {/* Mokomoji medžiaga */}
            {u.medziaga ? (
              <div className="flex flex-wrap gap-2">
                <button onClick={() => atsisiustiMedziaga(u.id_uzsiemimas, u.medziaga)} className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 hover:bg-accent">
                  <Download className="h-3.5 w-3.5" /> {u.medziaga}
                </button>
                {/\.(txt|md)$/i.test(u.medziaga) && (
                  <Button size="sm" variant="ghost" onClick={() => perziuretiTeksta(u.id_uzsiemimas, u.medziaga)}><Eye /> Skaityti</Button>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Mokomoji medžiaga neįkelta</p>
            )}

            {/* Testai */}
            {u.testai.map((t: any) => {
              const likoBandymu = t.bandymu_kiekis - (t.panaudotaBandymu ?? 0);
              return (
                <div key={t.id_testas} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <FlaskConical className="h-4 w-4 text-primary" />
                    <b>{t.pavadinimas}</b>
                    <span className="text-muted-foreground">· {t.laiko_limitas} min · iki {data(t.uzdarymo_data)}</span>
                    {yraStudentas && t.geriausias !== null && <Badge variant="success">{t.geriausias} / {t.maksimalus}</Badge>}
                    {!yraStudentas && <Badge variant="secondary">bandymų: {t.bandymuSkaicius}</Badge>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {yraStudentas && (
                      <Button size="sm" asChild disabled={likoBandymu <= 0}>
                        <Link to={`${kelias}/testai/${t.id_testas}`}>Spręsti testą ({likoBandymu} band.)</Link>
                      </Button>
                    )}
                    {yraStudentas && t.geriausias !== null && (
                      <Button size="sm" variant="outline" asChild><Link to={`${kelias}/testai/${t.id_testas}/rezultatai`}><Eye /> Rezultatai</Link></Button>
                    )}
                    {yraSavininkas && (
                      <>
                        <Button size="sm" variant="outline" asChild disabled={t.bandymuSkaicius === 0}>
                          <Link to={`${kelias}/testai/${t.id_testas}/rezultatai`}><Eye /> Rezultatai</Link>
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => redaguotiTesta(t.id_testas)}><Pencil /> Redaguoti</Button>
                        <Button size="sm" variant="outline" onClick={() => setSalinimas({
                          kelias: `/testai/${t.id_testas}`,
                          pavadinimas: `testas „${t.pavadinimas}“`,
                          ispejimas: t.bandymuSkaicius > 0 ? `Kartu bus pašalinti ir ${t.bandymuSkaicius} studentų bandymai su rezultatais.` : undefined,
                        })}><Trash2 /> Šalinti</Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Užduotys */}
            {u.uzduotys.map((z: any) => (
              <div key={z.id_uzduotis} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-primary" />
                  <b>{z.pavadinimas}</b>
                  <span className="text-muted-foreground">· terminas {data(z.uzdarymo_data)}</span>
                  {yraStudentas && z.manoBusena && <Badge variant={z.manoBusena === "Įvertinta" ? "success" : "warning"}>{z.manoBusena}{z.manoIvertinimas !== null ? `: ${z.manoIvertinimas}` : ""}</Badge>}
                  {!yraStudentas && <Badge variant="secondary">sprendimų: {z.sprendimuSkaicius}</Badge>}
                </div>
                <div className="flex flex-wrap gap-1">
                  {yraStudentas && <Button size="sm" asChild><Link to={`${kelias}/uzduotys/${z.id_uzduotis}`}>Atidaryti užduotį</Link></Button>}
                  {yraSavininkas && (
                    <>
                      <Button size="sm" variant="outline" asChild><Link to={`${kelias}/uzduotys/${z.id_uzduotis}/sprendimai`}><Users /> Sprendimai</Link></Button>
                      <Button size="sm" variant="outline" asChild><Link to={`${kelias}/uzduotys/${z.id_uzduotis}/redaguoti`}><Pencil /> Redaguoti</Link></Button>
                      <Button size="sm" variant="outline" onClick={() => setSalinimas({
                        kelias: `/uzduotys/${z.id_uzduotis}`,
                        pavadinimas: `užduotis „${z.pavadinimas}“`,
                        ispejimas: z.sprendimuSkaicius > 0 ? "Užduočiai jau pateikta sprendimų – sistema neleis jos pašalinti." : undefined,
                      })}><Trash2 /> Šalinti</Button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {u.testai.length === 0 && u.uzduotys.length === 0 && <p className="text-xs text-muted-foreground">Testų ir užduočių nėra</p>}
          </CardContent>
        </Card>
      ))}

      {/* Naujo užsiėmimo kūrimas (kurso dėstytojui) */}
      {yraSavininkas && (
        <Card className="max-w-xl">
          <CardContent className="flex gap-2 pt-5">
            <Input id="naujas-uzsiemimas" value={naujoPavadinimas} placeholder="Naujo užsiėmimo pavadinimas, pvz. Funkcijos" onChange={(e) => setNaujoPavadinimas(e.target.value)} />
            <Button variant="outline" onClick={pridetiUzsiemima}><Plus /> Pridėti užsiėmimą</Button>
          </CardContent>
        </Card>
      )}

      {tekstas && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">{tekstas.pavadinimas}</CardTitle>
            <Button size="sm" variant="ghost" onClick={() => setTekstas(null)}>Uždaryti</Button>
          </CardHeader>
          <CardContent><pre className="whitespace-pre-wrap text-sm">{tekstas.turinys}</pre></CardContent>
        </Card>
      )}

      <SalinimoPatvirtinimoLangas
        atidarytas={salinimas !== null}
        uzdaryti={() => setSalinimas(null)}
        kaSalinama={salinimas?.pavadinimas ?? ""}
        ispejimas={salinimas?.ispejimas}
        patvirtinti={patvirtintiSalinima}
      />
    </Page>
  );
}
