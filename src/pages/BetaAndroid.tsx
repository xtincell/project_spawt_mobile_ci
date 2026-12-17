import manifest from "../../scripts/android-beta-release.json";
import { playStoreLink } from "../lib/store-links";

export const betaAndroidRelease = manifest as { fileName: string; version: string; bytes: number } | null;

export default function BetaAndroid() {
  if (!betaAndroidRelease) return null;
  const apkPath = "/downloads/" + betaAndroidRelease.fileName;
  const size = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(betaAndroidRelease.bytes / 1_000_000);

  return (
    <section className="section legal">
      <div className="container container--narrow">
        <h1>SPAWT Bêta pour Android</h1>
        <p>Teste Ton gbonhi, Rapide et le nouvel accueil. Cette version d’essai s’installe à côté de SPAWT, directement depuis le site.</p>
        <a className="btn btn--primary" href={apkPath} download={betaAndroidRelease.fileName}>Télécharger l’APK Bêta</a>
        <p>{betaAndroidRelease.version} · {size} Mo · APK signé pour Android ARM</p>
        <p><a href={apkPath + ".sha256"}>Empreinte SHA-256</a></p>
        <p><a href={playStoreLink()}>Retrouver SPAWT sur Google Play</a></p>
      </div>
    </section>
  );
}
