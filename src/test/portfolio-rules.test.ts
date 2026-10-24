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

  it("keeps all three packages without prices", () => {
    const packages = document.querySelectorAll(".pkg");
    expect(packages).toHaveLength(3);
    for (const pkg of packages) {
      expect(pkg.textContent).not.toMatch(/[$€£]|\b(?:USD|COP|price)\b/i);
    }
  });

  it("places Pokémon unboxings only in the collectibles filter", () => {
    document.querySelector<HTMLButtonElement>('[data-f="collectibles"]')?.click();
    const visible = [...document.querySelectorAll<HTMLElement>(".work-card")].filter((card) => !card.hidden);
    expect(visible).toHaveLength(1);
    expect(visible[0]?.dataset["c"]).toBe("collectibles");
    document.querySelector<HTMLButtonElement>('[data-f="all"]')?.click();
    expect([...document.querySelectorAll<HTMLElement>(".work-card")].filter((card) => !card.hidden)).toHaveLength(11);
  });
});