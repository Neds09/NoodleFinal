// Kurso kortelė kursų sąraše, rekomendacijose ir mano kursuose. Paspaudus atidaromas Kurso aprašo langas.

import { Link } from "react-router-dom";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface KursoKortelesDuomenys {
  id_kursas: number;
  pavadinimas: string;
  aprasymas: string;
  sudetingumas: string;
  kategorijos: { id_kategorija: number; pavadinimas: string }[];
  destytojas: string;
  dalyviuSkaicius: number;
}

export function KursoKortele({ kursas, papildomaInfo }: { kursas: KursoKortelesDuomenys; papildomaInfo?: string }) {
  return (
    <Link to={`/kursai/${kursas.id_kursas}`} className="group">
      <Card className="flex h-full flex-col transition group-hover:border-primary/40 group-hover:shadow-md">
        <CardHeader>
          <div className="flex flex-wrap gap-1.5">
            {kursas.kategorijos.map((k) => <Badge key={k.id_kategorija} variant="secondary">{k.pavadinimas}</Badge>)}
            <Badge variant="outline">{kursas.sudetingumas}</Badge>
          </div>
          <CardTitle className="pt-1 text-base">{kursas.pavadinimas}</CardTitle>
          <CardDescription>{kursas.aprasymas}</CardDescription>
        </CardHeader>
        <CardFooter className="mt-auto justify-between gap-2 text-xs text-muted-foreground">
          <span>{kursas.destytojas}</span>
          {papildomaInfo ? <span className="text-right font-medium text-primary">{papildomaInfo}</span> : <span>{kursas.dalyviuSkaicius} dalyv.</span>}
        </CardFooter>
      </Card>
    </Link>
  );
}

// Spalvota kurso būsenos žymė
export function KursoBusena({ busena }: { busena: string }) {
  if (busena === "Paskelbtas") return <Badge variant="success">{busena}</Badge>;
  if (busena === "Laukia patvirtinimo") return <Badge variant="warning">{busena}</Badge>;
  return <Badge variant="destructive">{busena}</Badge>;
}
