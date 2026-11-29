import { useState } from "react";

const art = "/brand/accueil/";
const steps = [
  {
    action: "Accueil", title: "Où manger à Abidjan ?",
    detail: "Feuillette les suggestions du jour ou choisis un mode, du repas rapide à la sortie en duo.",
    screen: "app-accueil-59.webp", alt: "Accueil de SPAWT : cinq modes de découverte et la première des trois suggestions du jour.", icon: "etablissement",
  },
  {
    action: "Carte", title: "Une adresse près de toi.",
    detail: "Parcours la carte d’Abidjan et touche un repère pour découvrir le spawt.",
    screen: "app-carte-59.webp", alt: "Carte des adresses d’Abidjan dans SPAWT, avec un repère touché et le nom du lieu.", icon: "etablissement",
  },
  {
    action: "Fiche", title: "Fais connaissance avec le lieu.",
    detail: "Retrouve le quartier, les horaires, le temps de trajet et le budget par personne. Les onglets mènent aux avis, au menu et aux photos.",
    screen: "app-fiche-59.webp", alt: "Fiche d’un spawt, Sam’s : budget par personne, quartier, horaires et temps de trajet à pied.", icon: "commenter",
  },
  {
    action: "Avis", title: "L’avis d’Alexandre, en détail.",
    detail: "Dans l’onglet Avis de Le Cha, lis ce qu’il a goûté, regarde la photo de son assiette et ses notes pour la cuisine, le cadre et le service.",
    screen: "app-avis-59.webp", alt: "Avis d’Alexandre sur Le Cha dans SPAWT, avec sa photo et ses trois notes : cuisine, cadre et service.", icon: "commenter",
  },
  {
    action: "Menu", title: "Repère le plat qui te tente.",
    detail: "Parcours les plats par catégorie, du salé aux boissons, et retrouve le prix de chacun. Une recherche t’aide à trouver un plat précis.",
    screen: "app-menu-59.webp", alt: "Menu de Le Cha dans SPAWT : catégories Salé, Sucré et Boissons, et plats avec leurs prix en F CFA.", icon: "menu",
  },
  {
    action: "Sélections", title: "Un carnet, puis ses adresses.",
    detail: "Dans le mode Sélections, choisis un carnet, comme « Premiers pas côté ivoirien », pour découvrir les adresses qu’il réunit.",
    screen: "app-selection-59.webp", alt: "Mode Sélections de SPAWT avec les carnets « Premiers pas côté ivoirien » et « Trois pistes à goûter ».", icon: "hospitalite",
  },
  {
    action: "Envies", title: "Garde l’adresse et le plat.",
    detail: "Enregistre les lieux où tu veux aller. Tu peux aussi garder un plat de leur carte.",
    screen: "app-envies-59.webp", alt: "Écran Mes envies de SPAWT avant le premier enregistrement : Moka invite à chercher un lieu ou un plat.", icon: "plats",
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
          <img key={step.screen} src={art + step.screen} loading="lazy" decoding="async" width="786" height="1747" alt={step.alt} />
        </div>
        <figcaption aria-live="polite" aria-atomic="true"><strong>{step.title}</strong><span>{step.detail}</span></figcaption>
      </figure>
    </div>
  </section>;
}
