/* ═══════════════════════════════════════════════════════════
   FLAP MARKETING — experience orchestration
   Preloader → hero intro → scroll choreography (GSAP + Lenis)
   + cursor, menu, magnetic, tilt, marquee, sliders, counters.
   ═══════════════════════════════════════════════════════════ */

import { createHeroScene } from "./webgl.js";

gsap.registerPlugin(ScrollTrigger);

const RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = window.matchMedia("(pointer: fine)").matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

/* ────────────────────────────────────────────────────────────
   Smooth scroll (Lenis) driven by the GSAP ticker
   ──────────────────────────────────────────────────────────── */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ duration: 1.15, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (target, opts = {}) => {
  if (lenis) lenis.scrollTo(target, { duration: 1.4, ...opts });
  else {
    const el = typeof target === "string" ? $(target) : target;
    if (el === 0 || target === 0) window.scrollTo(0, 0);
    else el?.scrollIntoView();
  }
};

/* ────────────────────────────────────────────────────────────
   Text splitting utilities (chars / words)
   ──────────────────────────────────────────────────────────── */
function splitWords(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words
    .map((w) => `<span class="word">${w}</span>`)
    .join(" ");
  return $$(".word", el);
}
function splitChars(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words
    .map(
      (w) =>
        `<span class="word">${[...w]
          .map((c) => `<span class="char">${c}</span>`)
          .join("")}</span>`
    )
    .join(" ");
  return $$(".char", el);
}

/* ────────────────────────────────────────────────────────────
   Custom cursor
   ──────────────────────────────────────────────────────────── */
if (FINE && !RM) {
  document.documentElement.classList.add("has-cursor");
  const cursor = $(".cursor");
  const label = $("#cursorLabel");
  const dotX = gsap.quickTo("#cursorDot", "x", { duration: 0.12, ease: "power3" });
  const dotY = gsap.quickTo("#cursorDot", "y", { duration: 0.12, ease: "power3" });
  const ringX = gsap.quickTo("#cursorRing", "x", { duration: 0.45, ease: "power3" });
  const ringY = gsap.quickTo("#cursorRing", "y", { duration: 0.45, ease: "power3" });

  window.addEventListener("pointermove", (e) => {
    cursor.classList.add("is-live");
    dotX(e.clientX); dotY(e.clientY);
    ringX(e.clientX); ringY(e.clientY);
  }, { passive: true });

  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("a, button, [data-cursor]");
    if (!t) return;
    const text = t.dataset.cursorLabel;
    if (text) { label.textContent = text; cursor.classList.add("cursor--label"); }
    else cursor.classList.add("cursor--hover");
  });
  document.addEventListener("pointerout", (e) => {
    const t = e.target.closest("a, button, [data-cursor]");
    if (t) cursor.classList.remove("cursor--hover", "cursor--label");
  });
}

/* ────────────────────────────────────────────────────────────
   Dubai clock
   ──────────────────────────────────────────────────────────── */
{
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai", hour12: false,
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const el = $("#dubaiTime");
  const tickClock = () => { el.textContent = fmt.format(new Date()); };
  tickClock();
  setInterval(tickClock, 1000);
}

/* ────────────────────────────────────────────────────────────
   WebGL hero (skipped for reduced motion — CSS fallback shows)
   ──────────────────────────────────────────────────────────── */
let heroScene = null;
if (!RM) {
  try {
    heroScene = createHeroScene($("#gl"));
    if (heroScene) gsap.ticker.add(heroScene.tick);
  } catch (e) {
    $("#gl").style.display = "none";
  }
}

/* ────────────────────────────────────────────────────────────
   Menu overlay
   ──────────────────────────────────────────────────────────── */
const menu = $("#menu");
const menuBtn = $("#menuBtn");
let menuOpen = false;

const menuTl = gsap.timeline({ paused: true });
menuTl
  .set(menu, { visibility: "visible" })
  .fromTo(".menu__bg", { clipPath: "inset(0 0 100% 0)" },
    { clipPath: "inset(0 0 0% 0)", duration: 0.75, ease: "power4.inOut" })
  .fromTo(".menu__link-text", { yPercent: 120 },
    { yPercent: 0, duration: 0.7, ease: "power4.out", stagger: 0.055 }, "-=0.25")
  .fromTo(".menu__index", { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.055 }, "<0.1")
  .fromTo(".menu__aside .menu__block", { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: 0.55, ease: "power3.out", stagger: 0.08 }, "-=0.5");

function setMenu(open) {
  menuOpen = open;
  menuBtn.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-hidden", !open);
  menu.classList.toggle("is-open", open);
  if (RM) menuTl.progress(open ? 1 : 0).pause();
  else if (open) menuTl.timeScale(1).play();
  else menuTl.timeScale(1.6).reverse();
  if (lenis) open ? lenis.stop() : lenis.start();
}
menuBtn.addEventListener("click", () => setMenu(!menuOpen));
window.addEventListener("keydown", (e) => { if (e.key === "Escape" && menuOpen) setMenu(false); });

/* anchor scrolling (also closes the menu) */
$$("[data-scroll-to]").forEach((a) => {
  a.addEventListener("click", (e) => {
    const href = a.getAttribute("href");
    if (!href?.startsWith("#")) return;
    e.preventDefault();
    if (menuOpen) {
      setMenu(false);
      gsap.delayedCall(RM ? 0 : 0.45, () => scrollTo(href));
    } else scrollTo(href);
  });
});
$("#toTop")?.addEventListener("click", () => scrollTo(0, { duration: 1.6 }));

/* ────────────────────────────────────────────────────────────
   Preloader → hero intro
   ──────────────────────────────────────────────────────────── */
const heroLines = $$(".hero__line-inner");
const heroReveals = $$("#hero [data-reveal]");
const badge = $(".hero__badge");

if (!RM) {
  gsap.set(heroLines, { yPercent: 112 });
  gsap.set(heroReveals, { y: 26, opacity: 0 });
  if (badge) gsap.set(badge, { scale: 0, rotation: -30 });
}

function heroIntro() {
  if (RM) return;
  gsap.timeline({ defaults: { ease: "power4.out" } })
    .to(heroLines, { yPercent: 0, duration: 1.15, stagger: 0.1 }, 0.05)
    .to(heroReveals, { y: 0, opacity: 1, duration: 0.9, stagger: 0.12 }, 0.55)
    .to(badge, { scale: 1, rotation: 0, duration: 1, ease: "back.out(1.6)" }, 0.8);
}

{
  const preloader = $("#preloader");
  if (RM) {
    preloader.remove();
  } else {
    const count = { v: 0 };
    const num = $("#plCount");
    gsap.timeline()
      .fromTo(".pl-char", { yPercent: 110 },
        { yPercent: 0, duration: 0.8, ease: "power4.out", stagger: 0.07 }, 0.1)
      .to(count, {
        v: 100, duration: 1.5, ease: "power2.inOut",
        onUpdate: () => { num.textContent = Math.round(count.v); },
      }, 0.2)
      .to("#plBar", { scaleX: 1, duration: 1.5, ease: "power2.inOut" }, 0.2)
      .to(".preloader__count, .preloader__bar", { opacity: 0, duration: 0.3 }, "+=0.1")
      .to(".pl-char", { yPercent: -115, duration: 0.6, ease: "power3.in", stagger: 0.05 }, "<")
      .to(preloader, {
        yPercent: -100, duration: 0.9, ease: "power4.inOut",
        onStart: heroIntro,
        onComplete: () => preloader.remove(),
      }, "-=0.15");
  }
}

/* ────────────────────────────────────────────────────────────
   Scroll choreography
   ──────────────────────────────────────────────────────────── */
if (!RM) {
  /* top progress bar */
  gsap.to("#progressBar", {
    scaleX: 1, ease: "none",
    scrollTrigger: { start: 0, end: () => document.documentElement.scrollHeight - innerHeight, scrub: 0.3 },
  });

  /* header hide / reveal */
  const header = $("#header");
  ScrollTrigger.create({
    start: 120, end: "max",
    onUpdate: (self) => header.classList.toggle("is-hidden", self.direction === 1),
    onLeaveBack: () => header.classList.remove("is-hidden"),
  });

  /* hero → webgl scroll link */
  if (heroScene) {
    ScrollTrigger.create({
      trigger: "#hero", start: "top top", end: "bottom top", scrub: true,
      onUpdate: (self) => heroScene.setScroll(self.progress),
    });
  }

  /* generic reveals (outside hero) */
  $$("[data-reveal]").forEach((el) => {
    if (el.closest("#hero")) return;
    gsap.fromTo(el, { y: 30, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  /* section titles — per-char rise */
  $$("[data-split]").forEach((el) => {
    const chars = splitChars(el);
    gsap.fromTo(chars, { y: "0.9em", opacity: 0, rotation: 5 }, {
      y: 0, opacity: 1, rotation: 0, duration: 0.7, ease: "power4.out",
      stagger: 0.016,
      scrollTrigger: { trigger: el, start: "top 86%" },
    });
  });

  /* manifesto — word-by-word scrub */
  {
    const words = splitWords($("#manifesto"));
    gsap.fromTo(words, { opacity: 0.14 }, {
      opacity: 1, stagger: 0.06, ease: "none",
      scrollTrigger: { trigger: "#manifesto", start: "top 78%", end: "bottom 45%", scrub: 0.4 },
    });
  }

  /* counters */
  $$("[data-counter]").forEach((el) => {
    const target = +el.dataset.counter;
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.to(obj, {
        v: target, duration: 1.8, ease: "power3.out",
        onUpdate: () => { el.textContent = Math.round(obj.v); },
      }),
    });
  });

  /* services — pinned horizontal scroll (desktop) */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 861px)", () => {
    const pin = $("#servicesPin");
    const track = $("#servicesTrack");
    const dist = () => {
      const style = getComputedStyle(pin);
      const pad = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      return Math.max(0, track.scrollWidth - (pin.clientWidth - pad));
    };
    const tween = gsap.to(track, {
      x: () => -dist(), ease: "none",
      scrollTrigger: {
        trigger: "#services", start: "top top",
        end: () => "+=" + dist(),
        pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true,
        onUpdate: (self) => gsap.set("#servicesProgress span", { scaleX: self.progress }),
      },
    });
    return () => tween.scrollTrigger?.kill();
  });
  mm.add("(max-width: 860px)", () => {
    $$(".svc").forEach((card) => {
      gsap.fromTo(card, { y: 40, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.8, ease: "power3.out", clearProps: "transform",
        scrollTrigger: { trigger: card, start: "top 90%" },
      });
    });
  });

  /* work cards — staggered rise */
  $$(".case").forEach((card, i) => {
    gsap.fromTo(card, { y: 60, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: (i % 3) * 0.08,
      clearProps: "transform",
      scrollTrigger: { trigger: card, start: "top 92%" },
    });
  });

  /* process — stacked cards compress as the next arrives */
  const steps = $$(".step");
  steps.forEach((step, i) => {
    const next = steps[i + 1];
    if (!next) return;
    gsap.to(step, {
      scale: 0.94, opacity: 0.5, transformOrigin: "center top", ease: "none",
      scrollTrigger: { trigger: next, start: "top 85%", end: "top 30%", scrub: true },
    });
  });

  /* footer wordmark rise */
  gsap.fromTo("#footerWord", { yPercent: 32 }, {
    yPercent: 0, ease: "none",
    scrollTrigger: { trigger: ".footer__word", start: "top 96%", end: "top 55%", scrub: 0.5 },
  });

  /* marquee — velocity-reactive */
  const rows = [
    { el: $("#marqueeA .marquee__track"), dir: -1 },
    { el: $("#marqueeB .marquee__track"), dir: 1 },
  ];
  const marqueeTweens = rows.map(({ el, dir }) =>
    gsap.fromTo(el,
      { xPercent: dir === 1 ? -50 : 0 },
      { xPercent: dir === 1 ? 0 : -50, duration: 24, ease: "none", repeat: -1 })
  );
  let boost = 1;
  if (lenis) {
    lenis.on("scroll", (e) => {
      boost = 1 + Math.min(Math.abs(e.velocity) / 12, 3.5);
    });
    gsap.ticker.add(() => {
      marqueeTweens.forEach((t) => {
        t.timeScale(gsap.utils.interpolate(t.timeScale(), boost, 0.08));
      });
      boost = gsap.utils.interpolate(boost, 1, 0.05);
    });
  }
}

/* ────────────────────────────────────────────────────────────
   Magnetic elements + tilt cards (fine pointers only)
   ──────────────────────────────────────────────────────────── */
if (FINE && !RM) {
  $$("[data-magnetic]").forEach((el) => {
    const strength = 0.32;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.4, ease: "power3.out" });
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" });
    });
  });

  $$("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(el, {
        rotationX: -py * 7, rotationY: px * 7, transformPerspective: 750,
        duration: 0.5, ease: "power2.out",
      });
    });
    el.addEventListener("pointerleave", () => {
      gsap.to(el, { rotationX: 0, rotationY: 0, duration: 0.8, ease: "power3.out" });
    });
  });

  /* CTA aurora follows the cursor */
  const glow = $("#ctaGlow");
  $("#contact")?.addEventListener("pointermove", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(glow, { xPercent: -50 + nx * 26, yPercent: -50 + ny * 26, duration: 1.1, ease: "power2.out" });
  });
}

/* ────────────────────────────────────────────────────────────
   Testimonials slider
   ──────────────────────────────────────────────────────────── */
{
  const voices = $$(".voice");
  const dotsWrap = $("#voiceDots");
  const DUR = 6;
  let idx = 0, timer = null;

  const dots = voices.map((_, i) => {
    const d = document.createElement("button");
    d.className = "voices__dot" + (i === 0 ? " is-active" : "");
    d.setAttribute("role", "tab");
    d.setAttribute("aria-label", `Testimonial ${i + 1}`);
    d.innerHTML = "<span></span>";
    d.addEventListener("click", () => go(i, true));
    dotsWrap.appendChild(d);
    return d;
  });
  dotsWrap.style.setProperty("--voice-dur", DUR + "s");

  function go(n, manual = false) {
    if (n === idx && !manual) return;
    n = (n + voices.length) % voices.length;
    const cur = voices[idx], next = voices[n];
    idx = n;
    if (RM) {
      voices.forEach((v, i) => v.classList.toggle("is-active", i === n));
    } else if (cur !== next) {
      gsap.to(cur, {
        opacity: 0, y: -16, duration: 0.4, ease: "power2.in",
        onComplete: () => { cur.classList.remove("is-active"); gsap.set(cur, { visibility: "hidden" }); },
      });
      next.classList.add("is-active");
      gsap.fromTo(next, { opacity: 0, y: 22, visibility: "visible" },
        { opacity: 1, y: 0, duration: 0.6, delay: 0.35, ease: "power3.out" });
    }
    dots.forEach((d, i) => {
      d.classList.remove("is-active");
      if (i === n) { void d.offsetWidth; d.classList.add("is-active"); }
    });
    arm();
  }
  function arm() {
    clearTimeout(timer);
    if (!RM) timer = setTimeout(() => go(idx + 1), DUR * 1000);
  }
  $("#voicePrev").addEventListener("click", () => go(idx - 1, true));
  $("#voiceNext").addEventListener("click", () => go(idx + 1, true));
  arm();
}

/* ────────────────────────────────────────────────────────────
   Fallbacks & housekeeping
   ──────────────────────────────────────────────────────────── */
if (RM) {
  document.documentElement.classList.add("reduced-motion");
  $("#progressBar").style.transform = "none";
}
window.addEventListener("load", () => ScrollTrigger.refresh());
