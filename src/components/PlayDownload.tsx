import { Link } from "react-router";
import { DOWNLOAD_HELP } from "../lib/config";
import type { Entry } from "../lib/pilot-entry";
import { playStoreLink } from "../lib/store-links";
import { PlatformIcon } from "./StoreBadges";

type Props = { entry?: Entry; onDownload?: () => void; className: string };

export default function PlayDownload({ entry, onDownload, className }: Props) {
  return <div className="pilot-offer">
    <a className={className} href={playStoreLink(entry)} rel="noreferrer" onClick={onDownload}>
      <PlatformIcon platform="googleplay" />
      Voir sur Google Play
    </a>
    <Link className="play-help" to={DOWNLOAD_HELP}>Problème de téléchargement ?</Link>
  </div>;
}
