import { DOWNLOAD_HELP } from "../lib/config";
import manifest from "../../scripts/android-beta-release.json";
import { playStoreLink } from "../lib/store-links";

export const betaAndroidRelease = manifest as { fileName: string; version: string; bytes: number } | null;

export default function BetaAndroid() {
  if (!betaAndroidRelease) return null;

  return (
    <section className="section legal">
      <div className="container container--narrow">
        <h1>SPAWT Bêta pour Android</h1>
        <p>Tu participes au test ? Garde ta version et suis les consignes de ton programme de test. Ne désinstalle pas l’application pour changer de version.</p>
        <p>Pour la version standard, vérifie sa disponibilité sur ton appareil.</p>
        <a className="btn btn--primary" href={playStoreLink()}>Voir SPAWT sur Google Play</a>
        <p><a href={DOWNLOAD_HELP}>Problème de téléchargement ?</a></p>
      </div>
    </section>
  );
}
