// Route /lieux/<id> : la fiche d'un lieu publié dans SPAWT.
// `?forme=onglets` montre la même fiche en onglets (choix de forme encore ouvert) ;
// sans paramètre, les rubriques se suivent sous une barre qui reste en haut.

import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { FicheAttente, FicheLieu, type Forme } from "../components/fiche/FicheLieu";
import { applyPageMeta } from "../components/PageMetadata";
import { ficheMeta, isPlaceId, loadFiche, type FicheData } from "../lib/fiche-lieu";
import "../styles/fiche-lieu.css";

type State = { status: "attente" } | { status: "absent" } | { status: "panne" } | { status: "pret"; fiche: FicheData };

export default function FichePage() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const forme: Forme = params.get("forme") === "onglets" ? "onglets" : "suite";
  const [state, setState] = useState<State>({ status: "attente" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isPlaceId(id)) { setState({ status: "absent" }); return; }
    const controller = new AbortController();
    setState(current => current.status === "pret" && current.fiche.id === id ? current : { status: "attente" });
    loadFiche(id.toLowerCase(), controller.signal)
      .then(fiche => { if (!controller.signal.aborted) setState(fiche ? { status: "pret", fiche } : { status: "absent" }); })
      .catch(() => { if (!controller.signal.aborted) setState(current => current.status === "pret" ? current : { status: "panne" }); });
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    if (state.status === "pret") applyPageMeta(ficheMeta(state.fiche));
    if (state.status === "absent") applyPageMeta({ title: "Lieu introuvable | SPAWT", description: "Ce lieu n’est pas publié dans SPAWT. Explore les autres adresses d’Abidjan.", noindex: true });
  }, [state]);

  // Lien direct vers une rubrique (#avis, #horaires…) : on l'amène à l'écran une fois la fiche affichée.
  const ready = state.status === "pret";
  useEffect(() => {
    if (!ready || !window.location.hash) return;
    document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView?.({ block: "start" });
  }, [ready]);

  if (state.status === "attente") return <FicheAttente />;
  if (state.status === "absent") return <section className="fiche-message">
    <h1>Ce lieu n’est pas sur la carte.</h1>
    <p>Il n’est pas, ou plus, publié dans SPAWT. Les autres adresses d’Abidjan t’attendent.</p>
    <Link className="fiche-bouton fiche-bouton--miel" to="/carte">Explorer la carte</Link>
  </section>;
  if (state.status === "panne") return <section className="fiche-message">
    <h1>La fiche ne s’affiche pas.</h1>
    <p>La connexion à SPAWT a échoué. Vérifie ta connexion, puis réessaie.</p>
    <button type="button" className="fiche-bouton fiche-bouton--miel" onClick={() => setAttempt(value => value + 1)}>Réessayer</button>
  </section>;
  return <FicheLieu key={state.fiche.id + forme} fiche={state.fiche} forme={forme} onRetry={() => setAttempt(value => value + 1)} />;
}
