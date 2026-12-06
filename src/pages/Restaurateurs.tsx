// /restaurateurs — porte d'entrée des gérants de lieux.
//
// La page reste GÉNÉRALE : elle dit ce que SPAWT montre d'un lieu aux
// spawters, et mène à la connexion de l'espace restaurateur. Elle ne décrit
// aucune fonction de cet espace (pro.spawt.online) : ce contenu sera écrit
// quand l'espace aura été vérifié.
//
// Tout ce qu'elle affirme vient de ce que la vitrine affirme déjà :
//  - le bloc « Dans l'app » de l'accueil (carte, fiche, menu, avis, envies) ;
//  - les CGU, article 6 (revendiquer sa fiche, répondre aux avis) ;
//  - l'accroche affichée sur la page de connexion publique de l'espace.
// Aucun tarif, aucun chiffre, aucun témoignage : les offres et leurs prix
// vivent dans les CGV, pas ici.

import { useEffect } from "react";
import { Link, useNavigationType } from "react-router";
import { CONTACT_EMAIL, PRO_URL } from "../lib/config";

import "../styles/restaurateurs.css";

const art = "/brand/accueil/";
const contact = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("SPAWT · mon établissement")}`;

const reperes = [
  {
    moka: "avatar-moka-vadrouille", title: "Un repère sur la carte",
    text: "Les spawters parcourent la carte d’Abidjan et touchent un repère pour découvrir un lieu.",
  },
  {
    moka: "avatar-moka-curieux", title: "Une fiche pour faire connaissance",
    text: "L’adresse, le budget par personne et la note de La Bande, réunis au même endroit.",
  },
  {
    moka: "avatar-moka-menu", title: "Le menu, plat par plat",
    text: "Les plats par catégorie, avec le prix de chacun et la date du relevé.",
  },
  {
    moka: "avatar-moka-regale", title: "Des avis vécus à table",
    text: "Une photo de l’assiette, et des notes pour la cuisine, le cadre et le service.",
  },
  {
    moka: "avatar-moka-coupdecoeur", title: "Une place dans leurs envies",
    text: "Un spawter peut enregistrer un lieu pour sa prochaine sortie, et garder un plat en favori.",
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
        <p className="pro-kicker">Espace restaurateurs</p>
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

    <section className="pro-space" aria-labelledby="pro-lieu-titre">
      <div className="pro-space-head">
        <p className="pro-kicker">Pour ton établissement</p>
        <h2 id="pro-lieu-titre">Ton lieu,<br />dans SPAWT<b>.</b></h2>
        <p>SPAWT est l’app pour choisir où manger à Abidjan. Voici ce que les spawters y trouvent d’un lieu comme le tien.</p>
      </div>
      <ul className="pro-reperes">
        {reperes.map(item => <li key={item.title}>
          <img src={art + item.moka + ".webp"} width="126" height="126" loading="lazy" decoding="async" alt="" />
          <div><h3>{item.title}</h3><p>{item.text}</p></div>
        </li>)}
      </ul>
    </section>

    <section className="pro-fiche" aria-labelledby="pro-fiche-titre">
      <div className="pro-fiche-copy">
        <p className="pro-kicker">Côté gérant</p>
        <h2 id="pro-fiche-titre">Revendique<br />ta fiche<b>.</b></h2>
        <p>Les gérants d’établissements peuvent revendiquer la fiche de leur lieu : écris à l’équipe pour lancer la démarche. Répondre aux avis engage ton établissement, sans pression sur les spawters.</p>
        <Link className="pro-link" to="/#dans-spawt">
          Voir les écrans de l’app<img src={art + "suivant.png"} width="14" height="16" alt="" />
        </Link>
      </div>
      <figure className="pro-phone">
        <img src={art + "app-fiche-0612.webp"} width="786" height="1747" loading="lazy" decoding="async"
          alt="Fiche d’un spawt dans l’app : photo, budget en billets, quartier, horaires et temps de trajet." />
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
