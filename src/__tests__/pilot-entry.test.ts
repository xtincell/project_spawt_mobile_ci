import { expect, it } from "vitest";
import { campaignEntry, isBrunchOffer, publicPilotLink } from "../lib/pilot-entry";

it.each([
  ["FB", "facebook"], [" instagram ", "instagram"], ["ig", "instagram"], ["TikTok", "tiktok"],
  ["Meta", "meta"], ["wa", "whatsapp"], ["other", "other"], ["unapproved", "unknown"],
])("normalise le réseau %s sans inventer la campagne", (value, source) => {
  expect(campaignEntry("?utm_source=" + encodeURIComponent(value))).toEqual({ source, medium: "", campaign: "", creative: "" });
});

it("conserve les champs vérifiables indépendants et écarte les doublons contradictoires", () => {
  const entry = campaignEntry("?utm_source=tiktok&utm_source=facebook&utm_medium=organic&utm_campaign=abidjan_beta_20261204&utm_content=private&token=example");
  expect(entry).toEqual({ source: "unknown", medium: "organic", campaign: "abidjan_beta_20261204", creative: "" });
  expect(publicPilotLink(entry)).toBe("https://spawt.online/?utm_medium=organic&utm_campaign=abidjan_beta_20261204#telecharger");
  expect(isBrunchOffer(entry)).toBe(false);
});

it("préserve un lien TikTok partiel entre appareils", () => {
  const entry = campaignEntry("?utm_source=tiktok&utm_content=pancakes_v2");
  expect(publicPilotLink(entry)).toBe("https://spawt.online/?utm_source=tiktok&utm_content=pancakes_v2#telecharger");
  expect(isBrunchOffer(entry)).toBe(false);
});
