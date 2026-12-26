import { Link } from "react-router";
import { useEffect, useRef } from "react";
import release from "../../scripts/android-release.json";
import { PlatformIcon } from "../components/StoreBadges";
import { CONTACT_EMAIL, PLAYSTORE_URL } from "../lib/config";
import "../styles/download-help.css";

const size = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(release.bytes / 1e6);

export default function DownloadHelp() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <article className="download-help" id="contenu-accueil" tabIndex={-1}>
    <Link className="help-back" to="/">← Accueil</Link>
    <div className="help-intro">
      <div>
        <p className="help-label">Aide Android</p>
        <h1 tabIndex={-1} ref={heading}>Problème de téléchargement ?</h1>
        <p>Essaie d’abord Google Play. La fiche te dira si tu peux installer SPAWT sur ton téléphone.</p>
        <a className="help-play" href={PLAYSTORE_URL}><PlatformIcon platform="googleplay" />Voir sur Google Play</a>
      </div>
      <img src="/brand/moka-curieux.webp" alt="" width="220" height="220" />
    </div>
    <section className="help-direct" aria-labelledby="direct-title">
      <div>
        <h2 id="direct-title">Téléchargement direct</h2>
        <p>Android 7 ou plus récent · ARM 32 ou 64 bits</p>
        <p>SPAWT {release.version} · build {release.build} · {size} Mo</p>
      </div>
      <a className="help-apk" href={"/downloads/" + release.fileName} download={release.fileName}>Télécharger l’APK <span aria-hidden="true">↓</span></a>
      <p className="help-warning">Installer une application hors de Google Play présente des risques. Utilise uniquement le fichier signé de ce site et garde Play Protect activé. <strong>Ne désinstalle pas SPAWT et n’efface pas tes données.</strong></p>
    </section>
    <h2>Questions fréquentes</h2>
    <details><summary>Google Play ne s’ouvre pas ou reste en attente</summary>
      <p>Vérifie ta connexion et l’espace libre. Si tu es dans une autre application, ouvre cette page dans le navigateur de ton téléphone et réessaie Google Play.</p>
    </details>
    <details><summary>Comment installer l’APK ?</summary>
      <p>Ouvre Fichiers, puis Téléchargements. Vérifie le nom <bdi>{release.fileName}</bdi>. Si Android demande une autorisation, limite-la à cette source le temps de l’installation, puis retire-la. En cas d’alerte de sécurité, arrête-toi.</p>
    </details>
    <details><summary>SPAWT est déjà installé ou Android refuse la mise à jour</summary>
      <p>La signature ou la version installée peut être différente. Ne désactive jamais Play Protect ni les protections Android pour forcer l’installation. Ne désinstalle pas SPAWT, ne reviens pas à une version antérieure et n’efface pas les données de l’application. Reprends la mise à jour depuis ta source d’origine pour préserver ton Palais, tes favoris et tes avis.</p>
    </details>
    <p className="help-contact">Besoin d’aide ? <a href={"mailto:" + CONTACT_EMAIL}>Écris à l’équipe SPAWT</a> sans envoyer de code de connexion.</p>
  </article>;
}
