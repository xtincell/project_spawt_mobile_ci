import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { receiveApk } from "../lib/apk-receipt";
import { refreshAndroidRelease, useAndroidRelease } from "../lib/android-release";
import { APPSTORE_URL, QUIZ_URL } from "../lib/config";
import { playStoreLink } from "../lib/store-links";
import { PlatformIcon } from "./StoreBadges";
import type { Entry } from "../lib/pilot-entry";

import { installDevice } from "../lib/install-device";

import type { TransferStatus } from "../lib/pilot-journey";

type DownloadProps = { onStatus?: (build: number, status: TransferStatus) => void; className?: string; onDownload?: () => void; onReceived?: (build:number,bytes:number)=>void; id?: string; transferPanel?: HTMLDivElement | null; entry?: Entry };
function saveFile(url: string, fileName: string) {
  const save = document.createElement("a");
  save.href = url;
  save.download = fileName;
  (document.querySelector("dialog.pilot-resume[open]") ?? document.body).append(save);
  try { save.click(); } finally { save.remove(); }
}
function DirectLink({ url }: { url: string }) {
  const absolute = new URL(url, window.location.origin).href;
  const [state, setState] = useState<"idle" | "copied" | "select">("idle");
  async function copy() {
    try { await navigator.clipboard.writeText(absolute); setState("copied"); }
    catch { setState("select"); }
  }
  return <div className="pilot-copy">
    <button type="button" onClick={() => void copy()}>Copier le lien direct de l’APK</button>
    {state === "copied" && <span role="status">Lien direct copié.</span>}
    {state === "select" && <input aria-label="Lien direct de l’APK" readOnly value={absolute}
      autoFocus onFocus={event => event.currentTarget.select()} />}
    <small>Garde cet onglet pour retrouver ton code de reprise.</small>
  </div>;
}

export function AndroidReleasePending({ failed }: { failed: boolean }) {
  return <div role="status" className="pilot-offer">{failed ? <>
    <small>Le téléchargement Android est momentanément indisponible.</small>
    <button type="button" className="accueil-apk" onClick={() => void refreshAndroidRelease(true)}>Réessayer le téléchargement</button>
  </> : <span aria-busy="true">Vérification du téléchargement Android…</span>}</div>;
}

export default function ApkDownload({ className, onDownload, onReceived, onStatus, id, transferPanel, entry }: DownloadProps) {
  const release = useAndroidRelease();
  const request = useRef<AbortController | null>(null);
  const stored = useRef<string | null>(null);
  const [saving, setSaving] = useState<{ url: string; name: string } | null>(null);
  const [transfer, setTransfer] = useState<"idle" | "loading" | "failed" | "native" | "cancelled">("idle");
  useEffect(() => () => {
    request.current?.abort();
    if (stored.current) URL.revokeObjectURL(stored.current);
  }, []);

  function stop() {
    const controller = request.current;
    if (!controller || !release) return;
    controller.abort();
    request.current = null;
    setTransfer("cancelled");
    onStatus?.(release.build, "cancelled");
  }

  function native() {
    if (!release) return;
    onDownload?.();
    stop();
    setTransfer("native");
    onStatus?.(release.build, "native_unmeasurable");
  }

  const measurable = Boolean(onReceived) && typeof URL.createObjectURL === "function"
    && typeof Blob !== "undefined" && typeof Blob.prototype.arrayBuffer === "function"
    && typeof AbortController === "function" && typeof fetch === "function";
  function measured() {
    if (!release || !onReceived || !measurable) return;
    onDownload?.();
    if (request.current) return;
    if (saving?.name === release.fileName) { saveFile(saving.url, saving.name); return; }
    if (stored.current) { URL.revokeObjectURL(stored.current); stored.current = null; setSaving(null); }
    const controller = new AbortController();
    request.current = controller;
    setTransfer("loading");
    void receiveApk(release, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      onReceived(release.build, blob.size);
      const url = URL.createObjectURL(blob);
      stored.current = url;
      setSaving({ url, name: release.fileName });
      setTransfer("idle");
      try { saveFile(url, release.fileName); } catch { /* The visible save link remains available. */ }
    }, () => {
      if (!controller.signal.aborted) {
        setTransfer("failed");
        onStatus?.(release.build, "interrupted");
      }
    }).catch(() => setTransfer("failed")).finally(() => {
      if (request.current === controller) request.current = null;
    });
  }
  if (installDevice() === "apple") return <div id={id} className="pilot-offer">
    {APPSTORE_URL
      ? <a className={className} href={APPSTORE_URL}>Ouvrir dans l’App Store</a>
      : <a className={className} href={QUIZ_URL}>Fais le quiz du Palais</a>}
    <small>{APPSTORE_URL ? "Pour iPhone" : "SPAWT arrive bientôt sur iPhone · Android dès maintenant"}</small>
  </div>;
  if (!release) return <AndroidReleasePending failed={release === null} />;
  const megabytes = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(release.bytes / 1e6);
  const direct = <a href={release.url} download={release.fileName} onClick={native}>Télécharger directement</a>;
  const feedback = transfer === "loading" ? <p role="status">Téléchargement en cours. Garde cette page ouverte.
      {" "}<button type="button" onClick={stop}>Annuler</button> · {direct}</p>
    : saving ? <p role="status">APK reçu par le navigateur. <a href={saving.url} download={saving.name}>Enregistrer le fichier APK</a> · {direct}</p>
    : transfer === "native" ? <p role="status">Le fichier a été confié au navigateur ({megabytes} Mo). {direct}</p>
    : transfer === "failed" ? <p role="status">Le transfert n’a pas abouti. {direct}</p>
    : transfer === "cancelled" ? <p role="status">Téléchargement annulé. {direct}</p> : null;
  // L'APK reste le premier choix (campagne mesurée, décision du 06/12/2026) ; Google Play vient en second.
  return <div id={id} className="pilot-offer">
    <div className="pilot-offer__stores">
      <a className={className} href={release.url} download={release.fileName} onClick={event => { if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) native(); }} rel="noreferrer">
        <img src="/brand/accueil/telecharger.png" width="24" height="24" alt="" />
        <span>Télécharger l’APK</span>
      </a>
      <a className="pilot-store" href={playStoreLink(entry)} rel="noreferrer" aria-label="Disponible sur Google Play">
        <PlatformIcon platform="googleplay" />
        <span><small>Disponible sur</small><strong>Google Play</strong></span>
      </a>
    </div>
    <small>APK Android · Gratuit · v{release.version} · build {release.build} · {megabytes} Mo</small>
    {measurable && <button type="button" className="pilot-verify" onClick={measured}>Télécharger avec vérification dans cet onglet</button>}
    {feedback && (transferPanel ? createPortal(<>{feedback}<DirectLink url={release.url} /></>,transferPanel) : <>{feedback}<DirectLink url={release.url} /></>)}
  </div>;
}
