import { gallery } from "./gallery.js";
// Native scroll is authoritative. The playhead smooths only the field, never
// scroll position, focus, or the nav. Section centers have a stable hold zone.
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const sections = [...document.querySelectorAll("main section")];
const milestones = [...document.querySelectorAll(".timeline article")];
const timeline = document.querySelector(".timeline");
const tools = document.querySelector(".tools");
const layout = { marks: new Float32Array(milestones.length) };
// Sample the document, not the animated article transforms. Convert to
// viewport space in render using only the scroll offset between refreshes.
function measureCompositions() {
  const rail = timeline.getBoundingClientRect().left;
  const heading = document.querySelector("#journey em").getBoundingClientRect();
  const phone = innerWidth <= 700;
  // Center of the timeline marker (12px inset and 11px diameter).
  const marker = 17.5;
  const start = milestones[0].offsetTop + marker;
  const end = milestones.at(-1).offsetTop + marker;
  const lead = phone ? 48 : 104;
  layout.top = start - lead;
  layout.length = end - start + lead * 2;
  layout.rail = rail - innerWidth / 2;
  layout.span = phone
    ? Math.max(12, rail - 16)
    : Math.min(200, rail - heading.right - 36);
  milestones.forEach(
    (node, i) =>
      (layout.marks[i] =
        (node.offsetTop + marker - layout.top) / layout.length),
  );
  const grid = tools.getBoundingClientRect();
  const gap =
    tools.children[1].offsetLeft -
    tools.children[0].offsetLeft -
    tools.children[0].offsetWidth;
  const title = document.querySelector("#skills h2").getBoundingClientRect();
  layout.core =
    tools.offsetTop + (phone ? (title.bottom - grid.top) / 2 : grid.height / 2);
  layout.radius = phone
    ? (grid.top - title.bottom) * 0.37
    : Math.min(gap * 0.425, grid.height * 0.41, innerHeight * 0.23);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const smooth = gsap.parseEase("sine.inOut");
export const state = { chapter: 0, highlight: -1 };
let heroCenter,
  heroSize,
  total,
  bounds = [],
  nodes = [],
  current = -1,
  step = -1;
function measure() {
  measureCompositions();
  const middle = innerHeight * 0.5;
  const art = document.querySelector("#art").getBoundingClientRect();
  heroCenter = scrollY + art.top + art.height / 2;
  heroSize = Math.min(art.width, art.height * 1.05);
  total = document.documentElement.scrollHeight - innerHeight;
  bounds = sections.map((el) => el.offsetTop - middle);
  nodes = milestones.map((el) => el.offsetTop - middle);
}
function chapter(y) {
  for (let i = 1; i < bounds.length; i++) {
    const radius = Math.min(
      innerHeight * 0.43,
      (bounds[i] - bounds[i - 1]) * 0.48,
      ((bounds[i + 1] ?? total + innerHeight) - bounds[i]) * 0.48,
    );
    if (y < bounds[i] - radius) return i - 1;
    if (y < bounds[i] + radius)
      return i - 1 + smooth((y - bounds[i] + radius) / (radius * 2));
  }
  return bounds.length - 1;
}
export function motion(onSection, signal) {
  const header = document.querySelector("header"),
    progress = document.querySelector("#progress");
  function track() {
    const y = window.scrollY;
    const next =
      y >= total - 2
        ? sections.length - 1
        : Math.max(
            0,
            bounds.findLastIndex((start) => start <= y),
          );
    if (next !== current) {
      current = next;
      onSection(current);
    }
    const active = Math.max(
      0,
      nodes.findLastIndex((start) => start < y),
    );
    if (step !== active) {
      step = active;
      milestones.forEach((el, i) => el.classList.toggle("active", i === step));
    }
    header.classList.toggle("compact", y > 48);
    progress.style.transform = `scaleX(${y / total})`;
  }
  function refresh() {
    measure();
    track();
  }
  refresh();
  window.addEventListener("scroll", track, { passive: true, signal });
  ScrollTrigger.addEventListener("refresh", refresh);
  const play = { y: 0 };
  const tween = gsap.to(play, {
    y: () => ScrollTrigger.maxScroll(window),
    ease: "none",
    scrollTrigger: {
      start: 0,
      end: "max",
      invalidateOnRefresh: true,
      scrub: 0.32,
    },
  });
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const defaults = { duration: 0.65, ease: "power3.out" };
    gsap
      .timeline({ defaults })
      .from(".copy > *", { opacity: 0.12, y: 16, stagger: 0.065 })
      .from(".rail", { opacity: 0 }, 0.22);
    gsap.from("#gallery", {
      scale: 0.89,
      opacity: 0,
      ease: "sine.out",
      scrollTrigger: {
        trigger: "#projects",
        start: "top 94%",
        end: "top 40%",
        scrub: 0.24,
      },
    });
    for (const group of [
      "#about > div",
      ".timeline article",
      ".row",
      ".tools article",
      "#contact .wrap > *",
    ]) {
      gsap.utils.toArray(group).forEach((item, i) => {
        gsap
          .timeline({
            defaults,
            scrollTrigger: {
              trigger: item,
              start: "top 94%",
              toggleActions: "play none none reverse",
            },
          })
          .from(item, {
            y: 22,
            opacity: 0.22,
            delay: 0.045 * (i % 3),
            clearProps: "transform,opacity",
          });
      });
    }
  });
  const disc = gallery(signal, reduced);
  const canvas = document.querySelector("#continuum"),
    dialog = document.querySelector("dialog");
  let previousY,
    scene,
    visible = true,
    lost = false,
    dirty = true,
    time = 0,
    x = 0,
    y = 0,
    influence = 0,
    over = false,
    tx = 0,
    ty = 0,
    last = 0,
    previous = -1;
  // Reuse the same snapshot for the lifetime of the persistent renderer.
  const frame = { layout };
  let previousScroll = -1;
  function render(now, delta) {
    if (document.hidden || dialog.open) {
      last = 0;
      return;
    }
    disc?.tick();
    if (!scene || lost || !visible) return;
    const stop = reduced.matches;
    const phase = stop ? current : chapter(play.y);
    // On short phones the loop lives below the buttons, not at a fixed
    // fraction of the viewport. Keep it aligned even before morphing begins.
    const heroY =
      innerWidth <= 700
        ? Math.min(0.5, 0.5 - (heroCenter - scrollY) / innerHeight)
        : 0;
    if (
      stop &&
      !dirty &&
      phase === previous &&
      ((phase !== 2 && phase !== 4) || scrollY === previousScroll) &&
      (phase >= 1 || heroY === previousY)
    )
      return;
    if (!stop && !dirty && innerWidth < 900 && now - last < 0.03) return;
    previousScroll = scrollY;
    previousY = heroY;
    const dt = last ? Math.min(0.18, now - last) : 0;
    last = now;
    dirty = false;
    previous = phase;
    if (!stop) {
      time += dt;
      influence += (Number(over) - influence) * (1 - Math.exp(-dt * 4));
      x += (tx - x) * (1 - Math.exp(-dt * 5));
      y += (ty - y) * (1 - Math.exp(-dt * 5));
    }
    state.chapter = phase;
    frame.chapter = phase;
    frame.middle = scrollY + innerHeight / 2;
    frame.clock = time;
    frame.x = stop ? 0 : x;
    frame.y = stop ? 0 : y;
    frame.highlight = state.highlight;
    frame.deltaMs = delta;
    frame.heroY = heroY;
    frame.heroSize = heroSize;
    frame.influence = stop ? 0 : influence;
    frame.still = stop;
    frame.elapsed = dt;
    scene.draw(frame);
  }
  function reset() {
    last = 0;
    dirty = true;
  }
  reduced.addEventListener("change", reset, { signal });
  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "mouse" && innerWidth > 900) {
        over = true;
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      }
    },
    { signal },
  );
  function release() {
    over = false;
    tx = ty = 0;
  }
  document.documentElement.addEventListener("pointerleave", release, {
    signal,
  });
  window.addEventListener("blur", release, { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      last = 0;
      dirty = true;
    },
    { signal },
  );
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = 0;
    dirty = true;
  });
  observer.observe(canvas);
  const resize = new ResizeObserver((entries) => {
    refresh();
    if (innerWidth <= 900) release();
    if (entries.some((entry) => entry.target === canvas)) scene?.resize();
    dirty = true;
  });
  resize.observe(canvas);
  // Font swaps and responsive text wrapping can shift both sections even
  // when the timeline and the tool grid retain their own dimensions.
  resize.observe(document.querySelector("main"));
  resize.observe(timeline);
  resize.observe(tools);
  resize.observe(document.querySelector("#art"));
  const fallback = () => {
    document.body.classList.add("no-gl");
    document.body.classList.remove("webgl");
    lost = true;
    reset();
  };
  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      fallback();
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lost = false;
      document.body.classList.remove("no-gl");
      scene?.resize();
      document.body.classList.toggle("webgl", !!scene);
      reset();
    },
    { signal },
  );
  gsap.ticker.add(render);
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    powerPreference: "low-power",
  });
  if (!gl) fallback();
  else
    import("./scene.js")
      .then(({ createScene }) => {
        if (signal.aborted) return;
        scene = createScene(canvas, gl, disc?.axis);
        reset();
        render(0, 0);
        document.body.classList.add("webgl");
      })
      .catch(fallback);
  signal.addEventListener("abort", () => {
    ScrollTrigger.removeEventListener("refresh", refresh);
    mm.revert();
    tween.scrollTrigger.kill();
    tween.kill();
    observer.disconnect();
    resize.disconnect();
    gsap.ticker.remove(render);
    scene?.dispose();
  });
  document.querySelectorAll(".tools article").forEach((item, i) => {
    const light = () => {
        state.highlight = i;
        dirty = true;
      },
      dim = () => {
        state.highlight = -1;
        dirty = true;
      };
    item.addEventListener("pointerenter", light, { signal });
    item.addEventListener("focus", light, { signal });
    item.addEventListener("pointerleave", dim, { signal });
    item.addEventListener("blur", dim, { signal });
  });
}
