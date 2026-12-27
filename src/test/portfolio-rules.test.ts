import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import content from "../site/content.html?raw";
import script from "../site/site.js?raw";
import sections from "../site/sections.js?raw";
import worlds from "../site/worlds.js?raw";

describe("Portfolio rules", () => {
  beforeEach(() => {
    document.body.innerHTML = content;
    new Function(script)();
  });

  it("keeps Mariana's contact email", () => {
    expect(document.querySelector("#addr")?.textContent).toBe("marilozanoron@gmail.com");
    expect(document.querySelector('a[href^="mailto:"]')?.getAttribute("href")).toBe(
      "mailto:marilozanoron@gmail.com?subject=UGC%20collaboration",
    );
  });

  it("keeps the United States and Colombia as the base", () => {
    const base = [...document.querySelectorAll(".facts div")].find(
      (row) => row.querySelector("dt")?.textContent === "Based in",
    );
    expect(base?.querySelector("dd")?.textContent).toBe("United States & Colombia");
  });

  it("shows paid and long-term partnerships with USD starting rates", () => {
    const section = document.querySelector("#packages");
    const packages = [...(section?.querySelectorAll(".pkg") ?? [])];
    expect(packages.map((pkg) => pkg.querySelector("h3")?.textContent)).toEqual([
      "Paid Partnerships",
      "Long-Term Partnerships",
    ]);
    expect(packages.map((pkg) => pkg.querySelector(".price b")?.textContent)).toEqual([
      "$150",
      "$650",
    ]);
    for (const pkg of packages)
      expect(pkg.querySelector(".price")?.textContent).toMatch(/Starting at[\s\S]*USD/i);
    expect(section?.textContent).not.toMatch(
      /Spotlight|Signature|unlimited usage|guarantee(?:d)? (?:results|performance)|€|£|\bCOP\b/i,
    );
    expect(section?.textContent).toMatch(/never unlimited by default/);
    const ctas = [...(section?.querySelectorAll<HTMLAnchorElement>(".pkg .btn") ?? [])];
    expect(ctas.map((a) => a.textContent)).toEqual([
      "Request a Campaign Quote",
      "Explore a Long-Term Partnership",
    ]);
    for (const a of ctas) expect(a.getAttribute("href")).toBe("#contact");
    ctas[1]?.click();
    expect(document.querySelector<HTMLTextAreaElement>("#cf-message")?.value).toMatch(
      /long-term partnership/,
    );
  });

  it("points every in-page link at a section that exists", () => {
    for (const a of document.querySelectorAll('a[href^="#"]')) {
      const href = a.getAttribute("href") ?? "";
      expect(document.querySelector(href), href).not.toBeNull();
    }
  });

  it("places Pokémon unboxings only in the Beyond beauty filter", () => {
    document.querySelector<HTMLButtonElement>('[data-f="beyond"]')?.click();
    const visible = [...document.querySelectorAll<HTMLElement>(".work-card")].filter(
      (card) => !card.hidden,
    );
    expect(visible).toHaveLength(3);
    for (const card of visible) expect(card.querySelector(".brand")?.textContent).toBe("Pokémon");
    document.querySelector<HTMLButtonElement>('[data-f="all"]')?.click();
    expect(
      [...document.querySelectorAll<HTMLElement>(".work-card")].filter((card) => !card.hidden),
    ).toHaveLength(23);
  });

  it("links every work card to its post in a new tab with a real preview", () => {
    for (const card of document.querySelectorAll(".work-card")) {
      const link = card.querySelector("a.work-link");
      expect(link?.getAttribute("href")).toMatch(
        /^https:\/\/www\.(instagram\.com\/(reel|p)\/[\w-]+\/$|amazon\.com\/shop\/marianalozanox\/)/,
      );
      expect(link?.getAttribute("target")).toBe("_blank");
      expect(card.querySelector(".ig-tag")?.textContent).toMatch(/^Watch on (Instagram|Amazon)$/);
      expect(card.querySelector(".obj")).toBeNull();
      const href = link?.getAttribute("href") ?? "";
      const video = card.querySelector("video.clip");
      if (video) {
        for (const attr of ["muted", "loop", "playsinline"])
          expect(video.hasAttribute(attr)).toBe(true);
        expect(video.getAttribute("preload")).toBe("none");
        expect(existsSync(`public${video.getAttribute("data-src")}`)).toBe(true);
        expect(existsSync(`public${card.querySelector("img.poster")?.getAttribute("src")}`)).toBe(
          true,
        );
      } else if (href.includes("instagram.com")) {
        expect(card.querySelector(".screen iframe.embed")?.getAttribute("src")).toBe(
          `${href}embed/`,
        );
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
      expect(
        document.querySelector(a.querySelector("use")?.getAttribute("href") ?? "#missing"),
      ).not.toBeNull();
    }
    expect(
      [...document.querySelectorAll("#socials a.social")].map((a) => a.getAttribute("href")).sort(),
    ).toEqual([...socials].sort());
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

  it("opens with the card pack and keeps the avatar in the cosplay scene", () => {
    expect(document.querySelector("#top h1")?.textContent).toBe("Mariana Lozano");
    expect(document.querySelector("#top .avatar-still")).toBeNull();
    const character = document.querySelector("#cosplay .avatar-still");
    expect(character?.getAttribute("src")).toBe("/avatar/mariana.webp");
    expect(character?.getAttribute("alt")).toMatch(/Mariana/);
    const photos = [...document.querySelectorAll("#about .reel-stack img")].map((img) =>
      img.getAttribute("src"),
    );
    expect(photos).toEqual(["/work/start1.jpeg", "/work/start3.jpeg", "/work/start2.jpeg"]);
    for (const src of photos) expect(existsSync(`public${src}`)).toBe(true);
  });

  it("ships every character and sticker image", () => {
    for (const img of document.querySelectorAll('img[src^="/avatar/"]'))
      expect(existsSync(`public${img.getAttribute("src")}`)).toBe(true);
    for (const name of ["art-head", "art-body", "art-eyes"])
      expect(existsSync(`public/avatar/${name}.webp`)).toBe(true);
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
    expect(document.querySelector("#form-status")?.textContent).toMatch(
      /name, a valid email and a message/,
    );
  });

  describe("with the section interactions", () => {
    beforeEach(() => {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe() {}
          unobserve() {}
          disconnect() {}
        },
      );
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      Element.prototype.scrollIntoView = () => {};
      new Function(sections)();
    });
    afterEach(() => vi.unstubAllGlobals());

    const price = () => document.querySelector("#b-price")?.textContent;
    const videos = (n: number) => {
      const range = document.querySelector<HTMLInputElement>("#b-count");
      if (!range) throw new Error("no slider");
      range.value = String(n);
      range.dispatchEvent(new Event("input"));
    };

    it("opens the pack and turns over the rare card", () => {
      new Function(worlds)();
      const rare = document.querySelector<HTMLElement>('[data-card="rare"]');
      document.querySelector<HTMLButtonElement>("#rip-open")?.click();
      expect(document.querySelector("#top")?.classList.contains("open")).toBe(true);
      expect(rare?.classList.contains("down")).toBe(true);
      rare?.querySelector("button")?.click();
      expect(rare?.classList.contains("down")).toBe(false);
      for (const id of ["concerts", "raves", "cosplay", "pokemon"]) {
        document.querySelector<HTMLButtonElement>(`[data-card="${id}"] button`)?.click();
        const link = document.querySelector("#rip-read a")?.getAttribute("href");
        expect(link).toBe(`#${id}`);
        expect(document.getElementById(id)).not.toBeNull();
      }
    });

    it("names only clips and pictures that exist in the hobby scenes", () => {
      for (const b of document.querySelectorAll<HTMLElement>("[data-open]"))
        expect(
          document.querySelector(`.work-card video[data-src="/work/${b.dataset["open"]}.mp4"]`),
        ).not.toBeNull();
      for (const img of document.querySelectorAll("#top img, #worlds img"))
        expect(existsSync(`public${img.getAttribute("src")}`)).toBe(true);
    });

    it("estimates packages from the starting rates on the cards", () => {
      const rates = [...document.querySelectorAll(".pkg .price b")].map((b) => b.textContent);
      videos(1);
      expect(price()).toBe(rates[0]);
      videos(2);
      expect(price()).toBe("$300");
      document.querySelector<HTMLInputElement>("#b-monthly")?.click();
      expect(price()).toBe(rates[1]);
    });

    it("sends the package to the message without losing what was typed", () => {
      const message = document.querySelector<HTMLTextAreaElement>("#cf-message");
      if (!message) throw new Error("no message field");
      message.value = "My own words.";
      videos(2);
      document.querySelector<HTMLButtonElement>("#b-send")?.click();
      videos(1);
      document.querySelector<HTMLButtonElement>("#b-send")?.click();
      expect(message.value).toMatch(/^My own words\./);
      expect(message.value).toMatch(/- 1 video\n/);
      expect(message.value.match(/I built this package/g)).toHaveLength(1);
    });

    it("fills the showreel wall only with clips from the work grid", () => {
      const tiles = [...document.querySelectorAll<HTMLElement>("#wall .wall-tile")];
      expect(new Set(tiles.map((t) => t.dataset["name"])).size).toBe(21);
      for (const t of tiles)
        expect(
          document.querySelector(`.work-card video[data-src="/work/${t.dataset["name"]}.mp4"]`),
        ).not.toBeNull();
    });

    it("opens one service at a time and keeps every brand reachable", () => {
      const names = [...document.querySelectorAll<HTMLButtonElement>(".svc-name")];
      expect(names).toHaveLength(12);
      names[3]?.click();
      expect(names.filter((b) => b.getAttribute("aria-expanded") === "true")).toEqual([names[3]]);
      for (const s of document.querySelectorAll<HTMLElement>("[data-clip]"))
        expect(existsSync(`public/work/${s.dataset["clip"]}.mp4`)).toBe(true);
      for (const b of document.querySelectorAll<HTMLButtonElement>(".brand-cats button")) {
        b.click();
        expect(document.getElementById(b.getAttribute("aria-controls") ?? "")?.hidden).toBe(false);
      }
    });
  });
});
