// Langas: Kurso kūrimo langas
// Panaudojimo atvejis: Sukurti kursą
// Navigacija: išeinančių jungčių nėra (sukūrus grįžtama į Mano kursų sąrašą)

import { useNavigate } from "react-router-dom";
import { Page, TikRolems } from "@/components/Layout";
import { api } from "@/lib/api";
import { KursoForma, type KursoDuomenys } from "./KursoForma";

export function KursoKurimoLangas() {
  const navigate = useNavigate();

  async function sukurti(duomenys: KursoDuomenys) {
    const atsakas = await api("/kursai", "POST", duomenys);
    navigate("/mano-kursai", { state: { pranesimas: atsakas.pranesimas } });
  }

  return (
    <Page langas="Kurso kūrimo langas" title="Naujas kursas" subtitle="Sukurtas kursas bus paskelbtas, kai jį patvirtins administratorius.">
      <TikRolems min="Dėstytojas">
        <KursoForma issaugoti={sukurti} />
      </TikRolems>
    </Page>
  );
}
