import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import siteCss from "../site/site.css?url";
import content from "../site/content.html?raw";
import siteJs from "../site/site.js?raw";
import sectionsJs from "../site/sections.js?raw";
import worldsCss from "../site/worlds.css?url";
import worldsJs from "../site/worlds.js?raw";
import interactiveJs from "../site/interactive.js?raw";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mariana Lozano — UGC Creator" },
      {
        name: "description",
        content:
          "Mariana Lozano, UGC creator for beauty and lifestyle brands. Portfolio, rates and contact.",
      },
      { property: "og:title", content: "Mariana Lozano — UGC Creator" },
      {
        property: "og:description",
        content: "UGC creator portfolio for beauty and lifestyle brands.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Grenze+Gotisch:wght@400..800&family=Reenie+Beanie&family=Figtree:wght@400;500;600&display=swap",
      },
      { rel: "stylesheet", href: siteCss },
      { rel: "stylesheet", href: worldsCss },
    ],
  }),
  component: Index,
});

function Index() {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The scripts rewrite the page as they start, so they must run once per page, even in strict mode.
    if (!page.current || page.current.dataset["ready"]) return;
    page.current.dataset["ready"] = "true";
    for (const js of [siteJs, sectionsJs, interactiveJs, worldsJs]) {
      // An error in one script must not take the whole page down with it.
      try {
        // eslint-disable-next-line no-new-func
        new Function(js)();
      } catch (error) {
        console.error(error);
      }
    }
  }, []);
  return <div ref={page} dangerouslySetInnerHTML={{ __html: content }} />;
}
