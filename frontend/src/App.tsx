// Visi sistemos langai ir jų adresai (maršrutai).
// Langų sąrašas atitinka ataskaitos 3.1 lentelę, navigacija – 3.30 pav. navigavimo planą.
// „Šalinimo patvirtinimo langas“ ir „Filtravimo langas“ yra dialogai, todėl atskiro adreso neturi.

import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { PrisijungimoTiekejas } from "@/lib/prisijungimas";

// Bendri langai
import { PagrindinisLangas } from "@/pages/bendri/PagrindinisLangas";
// Kursų posistemė
import { KursuSarasoLangas } from "@/pages/kursai/KursuSarasoLangas";
import { KursoAprasoLangas } from "@/pages/kursai/KursoAprasoLangas";
import { ManoKursuSarasoLangas } from "@/pages/kursai/ManoKursuSarasoLangas";
import { KursoKurimoLangas } from "@/pages/kursai/KursoKurimoLangas";
import { KursoRedagavimoLangas } from "@/pages/kursai/KursoRedagavimoLangas";
import { KursoUzsiemimuSarasoLangas } from "@/pages/kursai/KursoUzsiemimuSarasoLangas";
import { MedziagosIkelimoLangas } from "@/pages/kursai/MedziagosIkelimoLangas";
import { LaukianciuKursuSarasoLangas } from "@/pages/kursai/LaukianciuKursuSarasoLangas";

// HashRouter – adresai su #, todėl serveriui nereikia atskirų taisyklių kiekvienam langui
const Router = HashRouter;

export default function App() {
  return (
    <PrisijungimoTiekejas>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            {/* Bendri */}
            <Route path="/" element={<PagrindinisLangas />} />

            {/* Kursų posistemė */}
            <Route path="/kursai" element={<KursuSarasoLangas />} />
            <Route path="/kursai/:id" element={<KursoAprasoLangas />} />
            <Route path="/mano-kursai" element={<ManoKursuSarasoLangas />} />
            <Route path="/mano-kursai/naujas" element={<KursoKurimoLangas />} />
            <Route path="/mano-kursai/:id/redaguoti" element={<KursoRedagavimoLangas />} />
            <Route path="/kursai/:id/uzsiemimai" element={<KursoUzsiemimuSarasoLangas />} />
            <Route path="/kursai/:id/medziaga" element={<MedziagosIkelimoLangas />} />
            <Route path="/admin/laukiantys-kursai" element={<LaukianciuKursuSarasoLangas />} />

            {/* Nežinomas adresas – grįžtama į pagrindinį langą */}
            <Route path="*" element={<PagrindinisLangas />} />
          </Route>
        </Routes>
      </Router>
    </PrisijungimoTiekejas>
  );
}
