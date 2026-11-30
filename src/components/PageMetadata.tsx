import { useEffect } from "react";
import { useLocation } from "react-router";
import { metaTags, origin, pageMeta, softwareApplication, type PageMeta } from "../lib/seo";

/** Pose le titre, la description, les balises de partage et l'adresse canonique d'une page. */
export function applyPageMeta(page: PageMeta) {
  document.title = page.title;
  document.head.querySelectorAll("[data-spawt-seo]").forEach(node => node.remove());
  const add = (name: string, attributes: Record<string, string>) => {
    const element = document.createElement(name);
    element.setAttribute("data-spawt-seo", "");
    for (const [key, val] of Object.entries(attributes)) element.setAttribute(key, val);
    document.head.append(element);
    return element;
  };
  for (const [attr, tags] of Object.entries(metaTags(page))) {
    for (const [key, content] of Object.entries(tags)) if (content) add("meta", { [attr]: key, content });
  }
  if (page.path && !page.noindex) add("link", { rel: "canonical", href: origin + page.path });
  if (page.path === "/") add("script", { type: "application/ld+json" }).textContent = JSON.stringify(softwareApplication);
}

export function PageMetadata() {
  const { pathname } = useLocation();
  useEffect(() => applyPageMeta(pageMeta(pathname)), [pathname]);
  return null;
}
