// /legal/suppression-compte — Demande de suppression de compte, page PUBLIQUE
// (accessible sans connexion) exigée par le formulaire Data Safety de Google
// Play. Deux chemins : depuis l'app (Réglages → Supprimer mon compte,
// migration 0029 côté backend), ou par email pour ceux qui n'ont plus l'app.

import { Link } from "react-router";
import { CONTACT_EMAIL } from "../../lib/config";
import { usePageTitle } from "../../lib/use-page-title";

const MAILTO = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  "Suppression de compte SPAWT",
)}&body=${encodeURIComponent(
  "Bonjour,\n\nJe demande la suppression de mon compte SPAWT.\n\nMerci.",
)}`;

export default function SuppressionComptePage() {
  usePageTitle("Supprimer mon compte");
  return (
    <section className="section legal">
      <div className="container container--narrow">
        <h1>Supprimer ton compte SPAWT</h1>
        <p>
          Ton compte t'appartient — le supprimer aussi. Cette page est
          accessible sans connexion, comme l'exige Google Play, et s'applique à
          l'app SPAWT comme au portail spawt.online.
        </p>

        <h2>1. Dans l’application</h2>
        <p>
          Ouvre SPAWT puis&nbsp;: <strong>Profil → Réglages → Supprimer mon
          compte</strong>. Confirme ta demande. Le message de confirmation
          indique que la demande a été reçue. L’effacement définitif est
          une étape distincte. En cas d’erreur, tu peux aussi nous écrire.
        </p>

        <h2>2. Tu n'as plus l'app&nbsp;? Par email</h2>
        <p>
          Envoie un email à{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> avec l'objet
          «&nbsp;Suppression de compte SPAWT&nbsp;». Si tu utilises Google, écris
          depuis l’adresse liée à ton compte si tu le peux. Si tu n’as plus
          accès à cette adresse ou à ton numéro, indique-le dans ta demande.
          Une vérification peut être nécessaire. Ne communique jamais de
          mot de passe ni de code de connexion.
        </p>
        <p>
          <a className="btn" href={MAILTO}>
            Demander la suppression par email
          </a>
        </p>

        <h2>3. Délais et ce qui est supprimé</h2>
        <ul>
          <li>
            Notre équipe traite ta demande sous <strong>30 jours</strong> au maximum.
          </li>
          <li>
            Nous supprimons ton compte SPAWT, les identifiants et
            l’adresse e-mail qui lui sont associés chez SPAWT, ton numéro,
            ton Palais, ton historique de spawts et tes favoris. Si tu as
            utilisé Google, ton compte Google reste intact.
          </li>
          <li>
            Tes avis publiés restent visibles sous forme <strong>anonymisée</strong>,
            sans ton nom ni ton identifiant.
          </li>
          <li>
            Sont conservés le temps légal&nbsp;: les factures liées à un
            abonnement Gold (obligations comptables, cf.{" "}
            <Link to="/legal/cgv">CGV</Link>).
          </li>
        </ul>

        <h2>4. Le cadre légal</h2>
        <p>
          Cette procédure met en œuvre ton droit de suppression prévu par la{" "}
          <strong>loi ivoirienne n°&nbsp;2013-450 du 19 juin 2013</strong>{" "}
          relative à la protection des données à caractère personnel. Pour le
          détail des traitements et de tes autres droits (accès, rectification,
          opposition), voir la{" "}
          <Link to="/legal/confidentialite">politique de confidentialité</Link>.
          En cas de difficulté, tu peux saisir l'ARTCI.
        </p>
      </div>
    </section>
  );
}
