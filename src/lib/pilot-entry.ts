export type Entry = { source: string; medium: string; campaign: string; creative: string };

const networks = new Map(Object.entries({
  facebook: "facebook", fb: "facebook", instagram: "instagram", ig: "instagram",
  tiktok: "tiktok", meta: "meta", whatsapp: "whatsapp", wa: "whatsapp", other: "other",
}));

export function campaignEntry(search: string): Entry {
  const params = new URLSearchParams(search);
  function field(name: string) {
    const values = params.getAll(name).map(value => value.trim().toLowerCase());
    return new Set(values).size === 1 ? values[0] : "";
  }
  const medium = field("utm_medium");
  return {
    source: networks.get(field("utm_source")) ?? "unknown",
    medium: ["paid_social", "social", "organic"].includes(medium) ? medium : "",
    campaign: field("utm_campaign") === "abidjan_beta_20261204" ? "abidjan_beta_20261204" : "",
    creative: field("utm_content") === "pancakes_v2" ? "pancakes_v2" : "",
  };
}

export function isBrunchOffer(entry: Entry) {
  return ["facebook", "instagram"].includes(entry.source) && entry.medium === "paid_social"
    && entry.campaign === "abidjan_beta_20261204" && entry.creative === "pancakes_v2";
}

export function publicPilotLink(entry: Entry) {
  const url = new URL("https://spawt.online/");
  if (entry.source !== "unknown") url.searchParams.set("utm_source", entry.source);
  if (entry.medium) url.searchParams.set("utm_medium", entry.medium);
  if (entry.campaign) url.searchParams.set("utm_campaign", entry.campaign);
  if (entry.creative) url.searchParams.set("utm_content", entry.creative);
  url.hash = "telecharger";
  return url.href;
}
