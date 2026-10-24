import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import content from "../site/content.html?raw";
import script from "../site/site.js?raw";

describe("Portfolio rules", () => {
  beforeEach(() => {
    document.body.innerHTML = content;
    new Function(script)();
  });

  it("keeps Mariana's contact email", () => {
    expect(document.querySelector("#addr")?.textContent).toBe("marilozanoron@gmail.com");
    expect(document.querySelector('a[href^="mailto:"]')?.getAttribute("href")).toBe("mailto:marilozanoron@gmail.com?subject=UGC%20collaboration");
  });

  it("keeps the United States and Colombia as the base", () => {
    const base = [...document.querySelectorAll(".facts div")].find((row) => row.querySelector("dt")?.textContent === "Based in");
    expect(base?.querySelector("dd")?.textContent).toBe("United States & Colombia");
  });

  it("offers three collaboration categories without prices or fixed packages", () => {
    const packages = document.querySelectorAll("#packages .pkg");
    expect([...packages].map((pkg) => pkg.querySelector("h3")?.textContent)).toEqual([
      "Gifted Collaborations",
      "Paid Partnerships",
      "Long-Term Brand Partnerships",
    ]);
    const section = document.querySelector("#packages")?.textContent ?? "";
    expect(section).not.toMatch(/[$€£]|\b(?:USD|COP|price)\b|Spotlight|Signature|rounds? of revisions/i);
    const cta = document.querySelector<HTMLAnchorElement>("#packages .collab-cta a");
    expect(cta?.textContent).toBe("Let's Work Together");
    expect(document.querySelector(cta?.getAttribute("href") ?? "#missing")).not.toBeNull();
  });

  it("points every in-page link at a section that exists", () => {
    for (const a of document.querySelectorAll('a[href^="#"]')) {
      const href = a.getAttribute("href") ?? "";
      expect(document.querySelector(href), href).not.toBeNull();
    }
  });

  it("places Pokémon unboxings only in the Beyond beauty filter", () => {
    document.querySelector<HTMLButtonElement>('[data-f="beyond"]')?.click();
    const visible = [...document.querySelectorAll<HTMLElement>(".work-card")].filter((card) => !card.hidden);
    expect(visible).toHaveLength(3);
    for (const card of visible) expect(card.querySelector(".brand")?.textContent).toBe("Pokémon");
    document.querySelector<HTMLButtonElement>('[data-f="all"]')?.click();
    expect([...document.querySelectorAll<HTMLElement>(".work-card")].filter((card) => !card.hidden)).toHaveLength(23);
  });

  it("links every work card to its post in a new tab with a real preview", () => {
    for (const card of document.querySelectorAll(".work-card")) {
      const link = card.querySelector("a.work-link");
      expect(link?.getAttribute("href")).toMatch(/^https:\/\/www\.(instagram\.com\/(reel|p)\/[\w-]+\/$|amazon\.com\/shop\/marianalozanox\/)/);
      expect(link?.getAttribute("target")).toBe("_blank");
      expect(card.querySelector(".ig-tag")?.textContent).toMatch(/^Watch on (Instagram|Amazon)$/);
      expect(card.querySelector(".obj")).toBeNull();
      const href = link?.getAttribute("href") ?? "";
      const video = card.querySelector("video.clip");
      if (video) {
        for (const attr of ["muted", "loop", "playsinline"]) expect(video.hasAttribute(attr)).toBe(true);
        expect(video.getAttribute("preload")).toBe("none");
        expect(existsSync(`public${video.getAttribute("data-src")}`)).toBe(true);
        expect(existsSync(`public${card.querySelector("img.poster")?.getAttribute("src")}`)).toBe(true);
      } else if (href.includes("instagram.com")) {
        expect(card.querySelector(".screen iframe.embed")?.getAttribute("src")).toBe(`${href}embed/`);
      } else expect(card.querySelector(".screen img.poster")).not.toBeNull();
    }
    expect(document.querySelectorAll(".work-card video.clip").length).toBe(21);
  });

  it("shows the full name and social links in the top bar and socials section", () => {
    expect(document.querySelector(".nav .mono")?.textContent).toBe("Mariana Lozano");
    const socials = [
      "https://www.tiktok.com/@nefaitari",
      "https://www.instagram.com/marianalozanox/",
      "https://a.co/d/0dWYD6FR",
    ];
    const navLinks = [...document.querySelectorAll(".nav-social a")];
    expect(navLinks.map((a) => a.getAttribute("href"))).toEqual(socials);
    for (const a of navLinks) {
      expect(a.getAttribute("aria-label")).toBeTruthy();
      expect(document.querySelector(a.querySelector("use")?.getAttribute("href") ?? "#missing")).not.toBeNull();
    }
    expect([...document.querySelectorAll("#socials a.social")].map((a) => a.getAttribute("href")).sort()).toEqual([...socials].sort());
  });

  it("lists the ambassador links, opening in a new tab", () => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>("#socials .amb")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://medicube-pro.com/invite/3wMywyBJ",
      "https://community.morphe.com/s/mariana.lozano",
      "https://community.maccosmetics.com/s/mariana.lozano",
      "https://ystyle.co/xVzDe",
      "https://friends.charlottetilbury.com/a/nefaitari",
    ]);
    for (const a of links) expect(a.getAttribute("target")).toBe("_blank");
  });

  it("uses Mariana's photos in the hero and about sections", () => {
    const hero = [...document.querySelectorAll(".reel-stack img")].map((img) => img.getAttribute("src"));
    expect(hero).toEqual(["/work/start1.jpeg", "/work/start3.jpeg", "/work/start2.jpeg"]);
    expect(document.querySelector(".about-photo img")?.getAttribute("src")).toBe("/work/start3.jpeg");
    for (const src of [...hero, "/work/start3.jpeg"]) expect(existsSync(`public${src}`)).toBe(true);
  });

  it("offers Gmail and Outlook drafts when the email button is clicked", () => {
    document.querySelector<HTMLAnchorElement>("#mailto")?.click();
    const links = [...document.querySelectorAll<HTMLAnchorElement>("#toast a")];
    expect(links.map((a) => a.textContent)).toEqual(["Gmail", "Outlook"]);
    for (const a of links) {
      expect(a.href).toContain("marilozanoron@gmail.com");
      expect(a.target).toBe("_blank");
    }
  });

  it("has a contact form that requires name, email and message", () => {
    const form = document.querySelector<HTMLFormElement>("#contact-form");
    for (const name of ["name", "email", "message"]) {
      expect(form?.querySelector(`[name="${name}"]`)?.hasAttribute("required")).toBe(true);
    }
    form?.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(document.querySelector("#form-status")?.textContent).toMatch(/name, a valid email and a message/);
  });
});