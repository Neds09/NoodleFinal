// Langas: Kurso redagavimo langas
// Panaudojimo atvejis: Redaguoti kursą
// Navigacija: išeinančių jungčių nėra

import { useNavigate, useParams } from "react-router-dom";
import { Kraunama, Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { useDuomenys } from "@/lib/naudok";
import { KursoForma, type KursoDuomenys } from "./KursoForma";

export function KursoRedagavimoLangas() {
  return (
    <TikRolems min="Dėstytojas">
      <Redagavimas />
    </TikRolems>
  );
}

function Redagavimas() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { duomenys: kursas, klaida } = useDuomenys(`/kursai/${id}`);

  async function issaugoti(duomenys: KursoDuomenys) {
    const atsakas = await api(`/kursai/${id}`, "PUT", duomenys);
    navigate("/mano-kursai", { state: { pranesimas: atsakas.pranesimas } });
  }

  if (!kursas) return <Kraunama klaida={klaida} />;

  return (
    <Page langas="Kurso redagavimo langas" title="Kurso redagavimas" subtitle={kursas.pavadinimas}>
      <KursoForma
        pradiniai={{
          pavadinimas: kursas.pavadinimas,
          aprasymas: kursas.aprasymas,
          reikalavimai: kursas.reikalavimai.map((r: any) => r.id_kursas),
          sudetingumo_lygis: kursas.sudetingumo_lygis,
          kategorijos: kursas.kategorijos.map((k: any) => k.id_kategorija),
        }}
        issaugoti={issaugoti}
      />
    </Page>
  );
}
