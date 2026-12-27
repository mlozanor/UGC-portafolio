// Menu, video rows and the work carousel. Filters, email buttons and the contact form are in site.js, which runs first.
export function startPage() {
  const $ = (s) => [...document.querySelectorAll(s)],
    calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const cards = $(".car article");
  const play = (c) => {
    const v = c.querySelector("video");
    if (!v || calm) return;
    if (!v.src) v.src = v.dataset.src;
    v.play()
      .then(() => c.classList.add("live"))
      .catch(() => {});
  };
  const stop = (c) => {
    const v = c.querySelector("video");
    if (v) {
      v.pause();
      c.classList.remove("live");
    }
  };
  let mid = null; // the card in the middle of the carousel
  // site.js starts every clip on screen; in the carousel only the middle one should run
  cards.forEach((c) => {
    const v = c.querySelector("video");
    if (v) v.addEventListener("play", () => c !== mid && stop(c));
  });
  // the work carousel: the middle video is big and plays, the others wait on both sides
  const car = document.querySelector(".car"),
    [back, count, on] = document.querySelector(".arrows.mid").children;
  let list = cards,
    busy = 0,
    near = false;
  const midOf = (c) => c.offsetLeft + c.offsetWidth / 2,
    centre = (c, how) =>
      car.scrollTo({
        left: midOf(c) - car.clientWidth / 2,
        behavior: how || (calm ? "auto" : "smooth"),
      });
  function turn() {
    busy = 0;
    const x = car.scrollLeft + car.clientWidth / 2,
      w = list[0].offsetWidth;
    let best = list[0],
      bd = 1e9;
    for (const c of list) {
      const d = (midOf(c) - x) / w,
        a = Math.min(1, Math.abs(d)),
        k = Math.max(-2.5, Math.min(2.5, d));
      if (Math.abs(d) < bd) {
        bd = Math.abs(d);
        best = c;
      }
      c.style.setProperty(
        "--turn",
        calm
          ? "none"
          : `perspective(1100px) translateX(${-k * 5}%) rotateY(${-Math.max(-1, Math.min(1, d)) * 24}deg) scale(${1 - a * 0.16})`,
      );
      c.style.setProperty("--dim", 1 - a * 0.45);
      c.style.setProperty("--say", Math.max(0, 1 - a * 1.6));
    }
    if (best !== mid) {
      if (mid) {
        stop(mid);
        mid.classList.remove("mid");
      }
      mid = best;
      mid.classList.add("mid");
      if (near) play(mid);
      const n = list.indexOf(mid);
      count.textContent = `${n + 1} / ${list.length}`;
      back.disabled = !n;
      on.disabled = n === list.length - 1;
    }
  }
  const later = () => (busy = busy || requestAnimationFrame(turn));
  car.addEventListener("scroll", later, { passive: true });
  const begin = () => {
    centre(list[innerWidth > 760 ? Math.min(3, (list.length - 1) >> 1) : 0], "instant");
    turn();
  };
  let wide = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== wide) {
      wide = innerWidth;
      centre(mid, "instant");
      turn();
    }
  });
  const go = (n) => {
    const c = list[list.indexOf(mid) + n];
    if (c) centre(c);
  };
  back.onclick = () => go(-1);
  on.onclick = () => go(1);
  car.addEventListener("keydown", (e) => {
    const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (n) {
      e.preventDefault();
      go(n);
    }
  });
  cards.forEach((c) =>
    c.addEventListener("click", (e) => {
      if (c !== mid) {
        e.preventDefault();
        centre(c);
      }
    }),
  ); // a side video comes to the middle first
  new IntersectionObserver(
    (es) => {
      near = es[es.length - 1].isIntersecting;
      if (mid) near ? play(mid) : stop(mid);
    },
    { threshold: 0.3 },
  ).observe(car);
  $(".filters button").forEach((b) =>
    b.addEventListener("click", () => {
      if (mid) {
        stop(mid);
        mid.classList.remove("mid");
      }
      mid = null;
      list = cards.filter((c) => !c.hidden);
      begin();
    }),
  );
  begin();
  const moved = () => document.body.classList.toggle("moved", scrollY > innerHeight * 3.7);
  addEventListener("scroll", moved, { passive: true });
  moved();
  // big videos: each plays while it is on screen, the row slides sideways when it does not fit
  const shown = new IntersectionObserver(
    (es) => es.forEach((e) => (e.isIntersecting ? play(e.target) : stop(e.target))),
    { threshold: 0.35 },
  );
  $(".strip").forEach((row) => {
    const items = [...row.children],
      bar = row.nextElementSibling,
      [prev, next] = bar.children;
    items.forEach((li) => shown.observe(li.querySelector(".frame")));
    const step = (n) =>
      row.scrollBy({
        left: n * (items[1].offsetLeft - items[0].offsetLeft),
        behavior: calm ? "auto" : "smooth",
      });
    const ends = () => {
      const room = row.scrollWidth - row.clientWidth;
      bar.hidden = room < 4;
      prev.disabled = row.scrollLeft < 4;
      next.disabled = row.scrollLeft > room - 4;
    };
    prev.onclick = () => step(-1);
    next.onclick = () => step(1);
    row.addEventListener("scroll", ends, { passive: true });
    addEventListener("resize", ends);
    ends();
  });
  // light up the menu word for the part being read
  const parts = $("main section"),
    words = $('nav a[href^="#"]'),
    group = { niches: "about", "beyond-beauty": "work", process: "services" };
  const here = () => {
    const now = parts.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.45).pop(),
      id = now && (group[now.id] || now.id);
    words.forEach((a) =>
      a.hash === "#" + id
        ? a.setAttribute("aria-current", "true")
        : a.removeAttribute("aria-current"),
    );
  };
  addEventListener("scroll", here, { passive: true });
  here();
  const intro = document.querySelector(".intro"),
    leave = () => {
      const k = Math.max(0, 1 - (scrollY / innerHeight) * 2.2);
      intro.style.opacity = k;
      intro.parentNode.style.setProperty("--k", k);
      if (k < 1) intro.style.animation = "none";
      intro.style.visibility = k ? "" : "hidden";
    };
  addEventListener("scroll", leave, { passive: true });
  leave(); // the words step aside as the camera moves in
  const menu = document.querySelector("details");
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) menu.open = false;
  });
}
