// /restaurateurs — porte d'entrée des gérants de lieux vers SPAWT Pro.
//
// Tout ce que la page affirme vient de deux sources, et d'elles seules :
//  1. ce que SPAWT Pro dit de lui-même (pro.spawt.online : sa page de
//     connexion, sa description, son « À propos de cette démo ») ;
//  2. ce que la vitrine affirme déjà (bloc « Dans l'app », CGU § 6).
// Aucun tarif, aucun chiffre, aucun témoignage : les offres et leurs prix
// vivent dans les CGV et dans l'espace Pro, pas ici.
//
// SPAWT Pro se présente aujourd'hui comme un espace de DÉMONSTRATION autour
// d'un établissement fictif. La page le dit : un gérant qui se connecte ne
// doit pas croire qu'il publie dans l'app.

import { useEffect } from "react";
import { Link, useNavigationType } from "react-router";
import { CONTACT_EMAIL, PRO_URL } from "../lib/config";

import "../styles/restaurateurs.css";

const art = "/brand/accueil/";
const contact = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("SPAWT Pro · mon établissement")}`;

const possibilities = [
  {
    moka: "avatar-moka-menu", title: "Ta fiche et ton menu",
    text: "Tiens à jour les informations de ton lieu, tes plats et leurs prix, pour aider les spawters à choisir.",
  },
  {
    moka: "avatar-moka-curieux", title: "Les retours des spawters",
    text: "Lis ce qu’ils ont vécu chez toi, les points appréciés et les pistes pour progresser. Puis réponds-leur.",
  },
  {
    moka: "avatar-moka-cherche", title: "Les Palais",
    text: "Explore les goûts associés à ton lieu et ce qui intéresse tes spawters.",
  },
  {
    moka: "avatar-moka-regale", title: "Programmes et promos",
    text: "Un programme crée un rendez-vous. Une promo donne un petit coup de pouce.",
  },
  {
    moka: "avatar-moka-recommande", title: "Ton plan d’amélioration",
    text: "Les idées des spawters deviennent des améliorations concrètes pour ton lieu.",
  },
] as const;

export default function Restaurateurs() {
  // La page partage sa mise en page avec l'accueil : sans cela, un clic dans
  // le pied de page de l'accueil ferait arriver en bas de celle-ci. Un retour
  // arrière garde la position que le navigateur restaure.
  const navigation = useNavigationType();
  useEffect(() => { if (navigation === "PUSH") window.scrollTo({ top: 0, behavior: "instant" }); }, [navigation]);
  return <div className="pro" id="contenu-accueil" tabIndex={-1}>
    <section className="pro-hero" aria-labelledby="pro-titre">
      <div className="pro-hero-copy">
        <p className="pro-kicker">SPAWT Pro · espace restaurateurs</p>
        <h1 id="pro-titre">Les bons moments<br />se cultivent<b>.</b></h1>
        <p className="pro-lead">Fais vivre ton lieu. Écoute ceux qui le vivent. Et donne-leur de nouvelles raisons de revenir.</p>
        <div className="pro-actions">
          <a className="pro-button" href={PRO_URL} rel="noreferrer">
            Se connecter à SPAWT Pro<img src={art + "suivant.png"} width="18" height="20" alt="" />
          </a>
          <a className="pro-link" href={contact}>Écrire à l’équipe</a>
        </div>
        <p className="pro-note">Accès privé, par email et mot de passe.</p>
      </div>
      <div className="pro-hero-moka">
        <img src="/brand/moka-salut.webp" width="351" height="500" alt="Moka, le chat de SPAWT, salue de la patte." />
      </div>
    </section>

    <section className="pro-space" aria-labelledby="pro-espace-titre">
      <div className="pro-space-head">
        <p className="pro-kicker">Dans ton espace</p>
        <h2 id="pro-espace-titre">Écouter, puis<br />faire évoluer<b>.</b></h2>
        <p>Une seule intention : une meilleure prochaine visite.</p>
        <p className="pro-demo">
          <strong>Aujourd’hui, une démonstration.</strong> Tu explores SPAWT Pro avec Le Jardin, un établissement fictif. Ce que tu y publies n’apparaît pas dans l’app.
        </p>
      </div>
      <ul className="pro-possibilities">
        {possibilities.map(item => <li key={item.title}>
          <img src={art + item.moka + ".webp"} width="126" height="126" loading="lazy" decoding="async" alt="" />
          <div><h3>{item.title}</h3><p>{item.text}</p></div>
        </li>)}
      </ul>
    </section>

    <section className="pro-fiche" aria-labelledby="pro-fiche-titre">
      <div className="pro-fiche-copy">
        <p className="pro-kicker">Dans l’app</p>
        <h2 id="pro-fiche-titre">Ta fiche,<br />côté spawter<b>.</b></h2>
        <p>Dans SPAWT, les spawters retrouvent l’adresse d’un lieu, son budget par personne, son menu et la note de La Bande. Ils y lisent aussi les avis de ceux qui s’y sont attablés.</p>
        <Link className="pro-link" to="/#dans-spawt">
          Voir les écrans de l’app<img src={art + "suivant.png"} width="14" height="16" alt="" />
        </Link>
      </div>
      <figure className="pro-phone">
        <img src={art + "app-fiche-49.webp"} width="786" height="1704" loading="lazy" decoding="async"
          alt="Fiche d’un spawt avec son identité et les rubriques de l’établissement." />
      </figure>
    </section>

    <section className="pro-acces" aria-labelledby="pro-acces-titre">
      <div className="pro-acces-head">
        <img src="/brand/pin.webp" width="129" height="200" loading="lazy" alt="" />
        <h2 id="pro-acces-titre">Entrer dans<br />SPAWT Pro<b>.</b></h2>
      </div>
      <div className="pro-acces-card">
        <h3>Tu as déjà un accès</h3>
        <p>Connecte-toi pour retrouver ton établissement.</p>
        <a className="pro-button pro-button--noir" href={PRO_URL} rel="noreferrer">
          Se connecter<img src={art + "suivant.png"} width="18" height="20" alt="" />
        </a>
      </div>
      <div className="pro-acces-card">
        <h3>Pas encore d’accès ?</h3>
        <p>Écris à l’équipe pour revendiquer la fiche de ton établissement, ou pour poser une question.</p>
        <a className="pro-mail" href={contact}>{CONTACT_EMAIL}</a>
      </div>
    </section>
  </div>;
}
