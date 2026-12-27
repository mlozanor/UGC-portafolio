import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import siteCss from "../site/site.css?url";
import content from "../site/content.html?raw";
import siteJs from "../site/site.js?raw";
import { startPage } from "../site/page.js";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mariana Lozano — UGC Creator" },
      { name: "description", content: "Mariana Lozano, UGC creator for beauty and lifestyle brands. Portfolio, rates and contact." },
      { property: "og:title", content: "Mariana Lozano — UGC Creator" },
      { property: "og:description", content: "UGC creator portfolio for beauty and lifestyle brands." },
      { property: "og:type", content: "website" },
      { name: "theme-color", content: "#070a0a" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preload", href: "/fonts/fell-roman.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "preload", href: "/fonts/fell-italic.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "preload", href: "/fonts/figtree.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: siteCss },
    ],
  }),
  component: Index,
});

function Index() {
  useEffect(() => {
    // eslint-disable-next-line no-new-func
    new Function(siteJs)();
    startPage();
    import("../site/lake.js")
      .then((lake) => lake.startLake())
      .catch(() => document.body.classList.add("no3d"));
  }, []);
  return <div dangerouslySetInnerHTML={{ __html: content }} />;
}
