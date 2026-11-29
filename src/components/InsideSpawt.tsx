import { useState } from "react";

const art = "/brand/accueil/";
const steps = [
  {
    action: "Accueil", title: "Où manger à Abidjan ?",
    detail: "Feuillette les idées du jour ou choisis un contexte, du repas rapide à la sortie en duo.",
    screen: "app-accueil-56.webp", alt: "Accueil de SPAWT avec les cinq contextes de découverte et les suggestions du jour.", icon: "etablissement",
  },
  {
    action: "Carte", title: "Une adresse près de toi.",
    detail: "Parcours la carte d’Abidjan et touche un repère pour découvrir le spawt.",
    screen: "app-carte-explorer.webp", alt: "Carte des adresses d’Abidjan dans SPAWT.", icon: "etablissement",
  },
  {
    action: "Fiche", title: "Fais connaissance avec le lieu.",
    detail: "Retrouve l’adresse, le budget par personne et la note de La Bande. Touche le nombre de spawters pour lire leurs avis.",
    screen: "app-fiche-49.webp", alt: "Fiche d’un spawt avec son identité et les rubriques de l’établissement.", icon: "commenter",
  },
  {
    action: "Avis", title: "Le burger d’Alexandre, en détail.",
    detail: "Ouvre son avis pour voir la photo de son assiette et les notes qu’il donne à la cuisine, au cadre et au service.",
    screen: "app-avis-49.webp", alt: "Avis d’Alexandre sur Le Cha avec sa photo du burger coupé et ses trois notes.", icon: "commenter",
  },
  {
    action: "Menu", title: "Repère le plat qui te tente.",
    detail: "Parcours les plats par catégorie et retrouve le prix de chacun. Les infos du menu indiquent la date du relevé.",
    screen: "app-menu-49.webp", alt: "Menu dans SPAWT avec les plats classés par catégorie et leurs prix en F CFA.", icon: "menu",
  },
  {
    action: "Sélections", title: "Une table pour un tête-à-tête.",
    detail: "Dans l’aperçu de Le Cha, ouvre « Rendez-vous d’Orient » pour découvrir les autres adresses de la sélection de novembre.",
    screen: "app-selection-49.webp", alt: "Distinction de Le Cha et sélection de novembre dans SPAWT.", icon: "hospitalite",
  },
  {
    action: "Envies", title: "Garde l’adresse et le plat.",
    detail: "Enregistre un spawt pour ta prochaine sortie. Tu peux aussi garder un plat dans tes favoris.",
    screen: "app-envies-enregistrees.webp", alt: "Mes envies dans SPAWT avec un lieu enregistré et un plat en favoris.", icon: "plats",
  },
] as const;

export function InsideSpawt() {
  const [selected, setSelected] = useState(0);
  const step = steps[selected];
  return <section className="inside" id="dans-spawt" aria-labelledby="inside-title">
    <div className="inside-inner">
      <div className="inside-copy">
        <p className="story-kicker">Dans l’app</p>
        <h2 id="inside-title">De la carte<br />à ta table<b>.</b></h2>
        <div className="inside-steps" role="group" aria-label="Parcourir les écrans de SPAWT">
          {steps.map((item, index) => <button key={item.action} type="button" aria-pressed={index === selected}
            aria-controls="apercu-app" onClick={() => setSelected(index)}>
            <img src={art + item.icon + ".png"} width="28" height="28" alt="" /><span>{item.action}</span>
            <img className="inside-arrow" src={art + "suivant.png"} width="18" height="18" alt="" />
          </button>)}
        </div>
      </div>
      <figure className="inside-stage" id="apercu-app" data-step={selected}>
        <div className="inside-phone">
          <img key={step.screen} src={art + step.screen} loading="lazy" decoding="async" width="780" height="1688" alt={step.alt} />
        </div>
        <figcaption aria-live="polite" aria-atomic="true"><strong>{step.title}</strong><span>{step.detail}</span></figcaption>
      </figure>
    </div>
  </section>;
}
