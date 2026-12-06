import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import { FALLBACK_ANDROID_RELEASE } from "../lib/android-release";
import { validResumeToken } from "../lib/pilot-journey";

const token = "233af3e8-a4cf-4522-a452-1fad03e45cf5";
const code = "AB101EF00CA3";
const campaign = (source: string) => "/?utm_source=" + source + "&utm_medium=paid_social&utm_campaign=abidjan_beta_20261204&utm_content=pancakes_v2#telecharger";
const actions: { p_visit_key: string; p_action: string; p_source: string; p_creative: string; p_campaign: string; p_medium: string }[] = [];
let clickStatus = 200;
afterEach(() => { Reflect.deleteProperty(navigator, "clipboard"); });
function renderLanding(url: string, device = "Android 14; Instagram") {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(device);
  window.history.replaceState({}, "", url);
  return render(<App />);
}
function getHero() { return within(screen.getByRole("region", { name: "Les spawts d’Abidjan" })); }

beforeEach(() => {
  actions.length = 0; clickStatus = 200;
  sessionStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!String(input).endsWith("/rpc/pilot_campaign_touch")) return new Response("", {status:503});
    const body = JSON.parse(String(init?.body));
    actions.push(body);
    if (body.p_action === "arrival") return Response.json({});
    return Response.json({resume_token: token, resume_code: code, expires_at: new Date(Date.now()+3600000).toISOString()}, {status:clickStatus});
  }));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it.each(["facebook", "instagram"])("relie une arrivée %s au clic explicite et à une seule reprise", async source => {
  const url = campaign(source);
  const {unmount} = renderLanding(url);
  expect(getHero().getByRole("heading", {name: "Envie d’un brunch ?"})).toBeVisible();
  const cta = getHero().getByRole("link", {name:/Télécharger l’APK/i});
  expect(cta.closest("#telecharger")).toBeTruthy();
  expect(cta).toHaveAttribute("download", FALLBACK_ANDROID_RELEASE.fileName);
  expect(cta).toHaveAttribute("href", "/downloads/" + FALLBACK_ANDROID_RELEASE.fileName);
  expect(cta.closest(".pilot-offer")).toHaveTextContent("build " + FALLBACK_ANDROID_RELEASE.build);
  expect(cta.closest(".pilot-offer")).toHaveTextContent(new Intl.NumberFormat("fr-FR", {maximumFractionDigits:1}).format(FALLBACK_ANDROID_RELEASE.bytes/1e6) + " Mo");
  expect(actions.map(a=>a.p_action)).toEqual(["arrival"]);
  expect(actions[0]).toMatchObject({p_source: source, p_campaign:"abidjan_beta_20261204", p_medium:"paid_social", p_creative:"pancakes_v2"});
  expect(validResumeToken(actions[0].p_visit_key)).toBe(true);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

  // Keep jsdom on the landing tab, as a real APK download does.
  cta.addEventListener("click", event=>event.preventDefault());
  fireEvent.click(cta);
  fireEvent.click(cta);
  const dialog = await screen.findByRole("dialog", {name:"Après l’installation"});
  expect(await within(dialog).findByText(code)).toBeVisible();
  expect(within(dialog).getByRole("link", {name:"Ouvrir SPAWT après installation"})).toHaveAttribute("href","https://spawt.online/reprendre/"+token);
  expect(actions.map(a=>a.p_action)).toEqual(["arrival","download_click"]);
  // The browser downloads the APK itself: the page never pulls the file into memory.
  expect(vi.mocked(fetch).mock.calls.some(([input]) => String(input).includes("/downloads/"))).toBe(false);
  expect(within(dialog).getByText(/Le fichier a été confié au navigateur/)).toBeVisible();
  expect(actions[1].p_visit_key).toBe(actions[0].p_visit_key);
  fireEvent.click(within(dialog).getByRole("button", {name:"Fermer"}));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  unmount();
  renderLanding(url);
  fireEvent.click(screen.getByRole("button", {name:"Retrouver mon code de reprise"}));
  expect(await within(screen.getByRole("dialog")).findByText(code)).toBeVisible();
  expect(actions).toHaveLength(2);
});

it("propose le quiz du Palais à un iPhone Instagram et garde la visite à l’étape arrivée", async () => {
  renderLanding(campaign("instagram"), "iPhone; Instagram");
  expect(getHero().getByRole("link", {name:"Fais le quiz du Palais"})).toHaveAttribute("href","https://quiz.spawt.online");
  expect(getHero().getByText(/arrive bientôt sur iPhone/)).toBeVisible();
  expect(screen.queryByRole("link",{name:/Télécharger l’APK/})).not.toBeInTheDocument();
  expect(getHero().queryByRole("link",{name:/App Store|Google Play/})).not.toBeInTheDocument();
  expect(actions.map(a=>a.p_action)).toEqual(["arrival"]);
});

it("transmet seulement le lien de campagne public à un autre téléphone", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {value: {writeText}, configurable: true});
  renderLanding(campaign("facebook") + "&token=secret", "Mozilla/5.0 (Windows NT 10.0)");
  const cta = getHero().getByRole("link", {name:/Télécharger l’APK/});
  expect(screen.queryByRole("dialog")).toBeNull();
  cta.addEventListener("click", event => event.preventDefault());
  fireEvent.click(cta);
  const handoff = within(await screen.findByRole("dialog"));
  expect(handoff.getByRole("img", {name:/QR code/})).toHaveAttribute("src", expect.stringMatching(/^data:image\/gif/));
  expect(handoff.queryByText(code)).toBeNull();
  fireEvent.click(handoff.getByRole("button", {name:"Copier le lien"}));
  expect(await handoff.findByText("Lien copié.")).toBeVisible();
  expect(writeText).toHaveBeenCalledWith("https://spawt.online" + campaign("facebook"));
});

it("laisse sélectionner le code quand le navigateur intégré refuse le presse-papiers", async () => {
  const writeText = vi.fn().mockRejectedValue(new Error("Permission refusée"));
  Object.defineProperty(navigator, "clipboard", {value: {writeText}, configurable: true});
  renderLanding(campaign("instagram"));
  const cta = getHero().getByRole("link", {name:/Télécharger l’APK/});
  cta.addEventListener("click", event => event.preventDefault());
  fireEvent.click(cta);
  fireEvent.click(await screen.findByRole("button", {name:"Copier le code"}));
  const field = await screen.findByRole("textbox", {name:"Code à copier"});
  expect(field).toHaveValue(code);
  expect(field).toHaveFocus();
  expect(screen.getByText(/Depuis Instagram, le téléchargement peut ne pas partir/)).toBeInTheDocument();
});

it("garde le réseau explicite et l’APK disponible quand l’attribution est indisponible", async () => {
  clickStatus = 503;
  renderLanding("/?utm_source=facebook&utm_content=pancakes_v2#telecharger");
  expect(getHero().getByRole("heading",{name:"Ce soir, on mange où ?"})).toBeVisible();
  const cta = getHero().getByRole("link",{name:/Télécharger l’APK/});
  cta.addEventListener("click",event=>event.preventDefault());
  fireEvent.click(cta);
  const retry = await screen.findByRole("button",{name:"Retrouver mon code"});
  expect(actions.map(a=>a.p_source)).toEqual(["facebook","facebook"]);
  clickStatus = 200;
  fireEvent.click(retry);
  expect(await screen.findByText(code)).toBeVisible();
  expect(new Set(actions.map(a=>a.p_visit_key)).size).toBe(1);
});

it("utilise des octets aléatoires sur un navigateur sans randomUUID et évite une clé faible sans crypto", async () => {
  const realCrypto = globalThis.crypto;
  vi.stubGlobal("crypto",{getRandomValues:realCrypto.getRandomValues.bind(realCrypto)});
  const first = renderLanding(campaign("facebook"));
  expect(validResumeToken(actions[0].p_visit_key)).toBe(true);
  first.unmount(); sessionStorage.clear(); actions.length=0;
  vi.stubGlobal("crypto", undefined);
  renderLanding(campaign("instagram"));
  const download = getHero().getByRole("link",{name:/Télécharger l’APK/});
  download.addEventListener("click",event=>event.preventDefault());
  fireEvent.click(download);
  await waitFor(()=>expect(screen.getByRole("button",{name:"Retrouver mon code"})).toBeVisible());
  expect(actions).toHaveLength(0);
});
