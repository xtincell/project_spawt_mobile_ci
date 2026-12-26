// Table de routage de la vitrine SPAWT.
//
// La page d'accueil (`/`), la page des restaurateurs (`/restaurateurs`, qui
// mène à SPAWT Pro) et les pages légales. Ces dernières ne sont
// pas décoratives : Apple et Google exigent une URL de politique de
// confidentialité ET un chemin de suppression de compte pour accepter une
// fiche sur les stores. Les retirer de la vitrine reviendrait à bloquer la
// publication de l'app qu'elle annonce.
//
// Plus de <PreviewGate> (le rideau d'avant-lancement est levé), plus de
// <AuthProvider> ni de <RequireAuth> (il n'y a plus rien à protéger).

import { BrowserRouter, Routes, Route } from "react-router";
import CarteRetiree from "./pages/CarteRetiree";
import { PageMetadata } from "./components/PageMetadata";
import Layout from "./components/Layout";
import { LeChaReview } from "./components/LeChaReview";
import { ResumeLanding } from "./components/PilotResume";
import ConfidentialitePage from "./pages/legal/ConfidentialitePage";
import CguPage from "./pages/legal/CguPage";
import CgvPage from "./pages/legal/CgvPage";
import SuppressionComptePage from "./pages/legal/SuppressionComptePage";
import NotFoundPage from "./pages/NotFoundPage";
import StatusPage from "./pages/StatusPage";
import BetaAndroid, { betaAndroidRelease } from "./pages/BetaAndroid";
import { PublicBrandProvider } from "./lib/public-brand";
import DirectionA from "./pages/proposals/DirectionA";
import DirectionB from "./pages/proposals/DirectionB";
import Accueil, { AccueilHeader } from "./pages/Accueil";
import Restaurateurs from "./pages/Restaurateurs";
import DownloadHelp from "./pages/DownloadHelp";
import { DOWNLOAD_HELP, RESTAURATEURS_PATH } from "./lib/config";
import DirectionC, { ShowcaseHeader } from "./pages/proposals/DirectionC";

export default function App() {
  return (
    <PublicBrandProvider><BrowserRouter>
      <PageMetadata />
      <Routes>
        <Route element={<Layout header={<AccueilHeader />} className="accueil-layout" />}>
          <Route path="/" element={<Accueil />} />
          <Route path={DOWNLOAD_HELP} element={<DownloadHelp />} />
          <Route path={RESTAURATEURS_PATH} element={<Restaurateurs />} />
          <Route path="/ouvrir/avis/le-cha-alexandre" element={<LeChaReview reader />} />
          <Route path="/trouvailles/:slug" element={<LeChaReview reader />} />
        </Route>
        {import.meta.env.DEV && <Route element={<Layout header={<ShowcaseHeader />} className="showcase-layout" />}>
          <Route path="/_propositions/c" element={<DirectionC />} />
        </Route>}
        <Route element={<Layout />}>
          {import.meta.env.DEV && <Route path="/_propositions/a" element={<DirectionA />} />}
          {import.meta.env.DEV && <Route path="/_propositions/b" element={<DirectionB />} />}
          <Route path="/carte" element={<CarteRetiree />} />
          <Route path="/reprendre/:token" element={<ResumeLanding />} />
          <Route path="/statut" element={<StatusPage />} />
          {betaAndroidRelease ? <Route path="/beta" element={<BetaAndroid />} /> : null}
          <Route path="/legal/confidentialite" element={<ConfidentialitePage />} />
          <Route path="/legal/cgu" element={<CguPage />} />
          <Route path="/legal/cgv" element={<CgvPage />} />
          <Route path="/legal/suppression-compte" element={<SuppressionComptePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter></PublicBrandProvider>
  );
}
