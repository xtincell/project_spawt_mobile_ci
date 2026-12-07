import { useState } from "react";

const art = "/brand/accueil/";
const steps = [
  {
    action: "Accueil", title: "Où manger à Abidjan ?",
    detail: "Feuillette tes trois suggestions du jour : ouvert ou fermé, budget et trajet d’un coup d’œil, et les visages de la Bande qui en parlent.",
    screen: "app-accueil-0712.webp", alt: "Accueil de SPAWT : les cinq façons de chercher, puis la première des trois suggestions du jour, Sam’s, ouvert jusqu’à 23 h, budget moyen en billets, à 12 min à pied, et les avis de la Bande.", icon: "etablissement",
  },
  {
    action: "Carte", title: "Une adresse près de toi.",
    detail: "Parcours la carte d’Abidjan et touche un repère pour découvrir le spawt.",
    screen: "app-carte-59.webp", alt: "Carte des adresses d’Abidjan dans SPAWT, avec un repère touché et le nom du lieu.", icon: "etablissement",
  },
  {
    action: "Fiche", title: "Fais connaissance avec le lieu.",
    detail: "Retrouve le budget en billets, le quartier, les horaires, le temps de trajet et la note de la Bande. Les onglets mènent aux avis, au menu et aux photos, et « Spawt le ! » reste sous le pouce.",
    screen: "app-fiche-0612.webp", alt: "Fiche d’un spawt, Le Chā : petit budget en billets, Zone 4, ouvert jusqu’à 22 h, à 6 min en voiture, et la note de la Bande, 3,7 sur 5.", icon: "commenter",
  },
  {
    action: "Avis", title: "L’avis d’Alexandre, en détail.",
    detail: "Dans l’onglet Avis de Le Chā, lis ce qu’il a goûté, regarde la photo de son assiette et ses notes pour la cuisine, le cadre et le service.",
    screen: "app-avis-0612.webp", alt: "Avis d’Alexandre sur Le Chā dans SPAWT : note 3,7 sur 5, cuisine 4, cadre 4, service 3, et le début de son texte.", icon: "commenter",
  },
  {
    action: "Menu", title: "Repère le plat qui te tente.",
    detail: "Parcours les plats par catégorie, du salé aux boissons, avec le prix et la description de chacun.",
    screen: "app-menu-0612.webp", alt: "Menu de Le Chā dans SPAWT : catégories Salé, Sucré et Boissons, et plats avec leurs prix en F CFA, comme le Tteokbokki à 5 500 F CFA.", icon: "menu",
  },
  {
    action: "Sélections", title: "Un carnet, puis ses adresses.",
    detail: "Dans le mode Sélections, choisis un carnet, comme « Premiers pas côté ivoirien », pour découvrir les adresses qu’il réunit.",
    screen: "app-selection-59.webp", alt: "Mode Sélections de SPAWT avec les carnets « Premiers pas côté ivoirien » et « Trois pistes à goûter ».", icon: "hospitalite",
  },
  {
    action: "Envies", title: "Garde l’adresse et le plat.",
    detail: "Enregistre les lieux où tu veux aller. Tu peux aussi garder un plat de leur carte.",
    screen: "app-envies-59.webp", alt: "Écran Mes envies de SPAWT : le lieu Le Cha enregistré et un plat gardé en favori, avec son prix.", icon: "plats",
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
