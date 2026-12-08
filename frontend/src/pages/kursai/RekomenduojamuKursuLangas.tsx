// Langas: Rekomenduojamų kursų langas
// Panaudojimo atvejis: Rekomenduoti kursą
// Navigacija: → Kurso aprašo langas

import { Kraunama, Page, Pranesimas, TikRolems } from "@/components/Layout";
import { useDuomenys } from "@/lib/naudok";
import { KursoKortele } from "./KursoKortele";

export function RekomenduojamuKursuLangas() {
  return (
    <TikRolems min="Studentas">
      <Rekomendacijos />
    </TikRolems>
  );
}

function Rekomendacijos() {
  const { duomenys, klaida } = useDuomenys("/rekomendacijos");
  if (!duomenys) return <Kraunama klaida={klaida} />;

  return (
    <Page
      langas="Rekomenduojamų kursų langas"
      title="Rekomenduojami kursai"
      subtitle={duomenys.personalizuota ? "Atrinkta pagal jūsų pomėgius ir kursus, kuriuos jau mokotės." : "Populiariausi kursai"}
    >
      {duomenys.kursai.length === 0 && <Pranesimas sekme="Jūs jau užsiregistravote į visus paskelbtus kursus." />}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {duomenys.kursai.map((k: any) => <KursoKortele key={k.id_kursas} kursas={k} papildomaInfo={k.priezastis} />)}
      </div>
    </Page>
  );
}
