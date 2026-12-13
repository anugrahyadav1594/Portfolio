import { projects } from "../projects.js";
import { show } from "./panel.js";
const stage = document.querySelector("#stage"),
  canvas = stage.querySelector("canvas"),
  pause = document.querySelector("#pause"),
  pages = document.querySelector("#pages");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let scene,
  visible = false,
  loading = false,
  paused = motion.matches,
  selected = false,
  hover = false,
  focus = false;
let width,
  height,
  limit,
  page = 0,
  count,
  frame,
  previous = 0,
  time = 0,
  vortexTime = 0,
  x = 0,
  y = 0,
  mx = 0,
  my = 0,
  zoom = 0;
// A lightweight still for unsupported devices, context loss and slow imports.
// Use a separate canvas: the WebGL canvas cannot also own a 2D context.
function drawFallback() {
  const still = document.createElement("canvas");
  still.width = still.height = 680;
  still.className = "fallback";
  still.setAttribute("aria-hidden", "true");
  stage.prepend(still);
  const ctx = still.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 50, 0, 630);
  ["#fc6dff", "#8a52ff", "#3364ff", "#32faff", "#30ffc4"].forEach((c, i) =>
    gradient.addColorStop(i / 4, c),
  );
  ctx.strokeStyle = gradient;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 84; i++) {
    ctx.beginPath();
    ctx.globalAlpha = i % 6 === 0 ? 0.6 : 0.13;
    for (let j = 0; j <= 360; j++) {
      const h = j / 360,
        phase = h * 21 + i * 0.42 + Math.sin(i) * h,
        r = (25 + 220 * h * h) * (1 + 0.15 * Math.sin(i * 2));
      ctx.lineTo(
        340 + Math.cos(phase) * r + 28 * Math.sin(h * 6),
        60 + 550 * h + Math.sin(phase) * r * 0.19 + 10 * Math.sin(i),
      );
    }
    ctx.stroke();
  }
}
const cards = projects
  .filter((p) => p.published !== false)
  .map((project) => {
    const card = document.createElement("button");
    card.className = "orbit";
    card.setAttribute("aria-haspopup", "dialog");
    card.style.setProperty("--tone", project.accentColor);
    for (const [tag, text] of [
      ["small", project.category],
      ["b", project.name],
      ["span", project.status],
    ]) {
      const el = document.createElement(tag);
      el.textContent = text;
      card.append(el);
    }
    card.onclick = () => {
      selected = true;
      card.classList.add("selected");
      show(project, () => {
        selected = false;
        card.classList.remove("selected");
        card.focus({ preventScroll: true });
        schedule();
      });
      schedule();
    };
    card.onpointerenter = (e) => {
      hover = e.pointerType === "mouse";
    };
    card.onpointerleave = () => {
      hover = false;
      schedule();
    };
    card.onfocus = () => {
      focus = card.matches(":focus-visible");
    };
    card.onblur = () => {
      focus = false;
      schedule();
    };
    stage.append(card);
    return card;
  });
function layout() {
  count = Math.min(limit, cards.length - page * limit);
  cards.forEach((el, i) => (el.hidden = Math.floor(i / limit) !== page));
  pages.hidden = cards.length <= limit;
  pages.querySelector("span").textContent =
    `${page + 1} / ${Math.ceil(cards.length / limit)}`;
  position();
  scene?.resize(width, height);
  schedule();
}
pages.querySelectorAll("button").forEach(
  (btn, i) =>
    (btn.onclick = () => {
      const n = Math.ceil(cards.length / limit);
      page = (page + n + (i ? 1 : -1)) % n;
      layout();
    }),
);
function position() {
  // Screen-facing billboards: reserve one horizontal lane per orbit so
  // even near/far crossings cannot obscure another project's title.
  for (let i = 0; i < count; i++) {
    const card = cards[i + page * limit],
      a =
        Math.PI * (i + 1) +
        0.66 * Math.sin(i * 4) +
        time * (0.085 + i * 0.005) +
        0.53 * Math.sin(time * 0.17) * Math.cos(i * 2.6),
      depth = Math.sin(a);
    const radius =
      (width / 2 - (limit === 3 ? 90 : 143)) *
      (0.8 + 0.19 * Math.sin(i * 2.3 + 0.35));
    const left = Math.cos(a) * radius + x * depth * 13,
      top =
        ((i + 0.5) / count - 0.5) * height +
        depth * 3 +
        Math.sin(time * 0.72 + i) * 3;
    card.style.transform = `translate(-50%,-50%) translate3d(${left}px,${top}px,0) scale(${0.966 + 0.034 * depth}) scale(var(--lift,1))`;
  }
}
function schedule() {
  if (!frame && visible && !document.hidden)
    frame = requestAnimationFrame(draw);
}
function draw(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  const dt = Math.min((now - previous) / 1000, 0.06);
  previous = now;
  const moving = !paused && !selected;
  // Hover holds the billboards still without freezing the installation, even
  // when scrolling lands a card underneath a stationary pointer.
  if (moving) vortexTime += dt * (hover || focus ? 0.45 : 1);
  if (moving && !focus && !hover) {
    time += dt;
    x += (mx - x) * 0.055;
    y += (my - y) * 0.055;
    position();
  }
  const target = selected && !paused ? 1 : 0;
  zoom += (target - zoom) * 0.1;
  scene?.draw(vortexTime, x, y, zoom, dt);
  if (moving || Math.abs(target - zoom) > 0.005) schedule();
}
function playback(stop) {
  paused = stop;
  pause.textContent = paused ? "Play motion" : "Pause motion";
  schedule();
}
pause.onclick = () => playback(!paused);
motion.onchange = () => playback(motion.matches);
playback(paused);
stage.onpointermove = (e) => {
  if (e.pointerType === "mouse" && limit !== 3) {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }
};
stage.onpointerleave = () => {
  mx = my = 0;
};
new ResizeObserver(() => {
  width = stage.clientWidth;
  height = stage.clientHeight;
  const n = width <= 700 ? 3 : 6;
  if (n !== limit) {
    limit = n;
    page = 0;
  }
  layout();
}).observe(stage);
async function init() {
  if (loading || scene) return;
  loading = true;
  if (!stage.querySelector(".fallback")) drawFallback();
  try {
    const gl = canvas.getContext("webgl2", { alpha: true });
    if (!gl) return;
    const { createScene } = await import("./tornado.js");
    scene = createScene(canvas, gl, stage.clientWidth < 960);
    scene.resize(stage.clientWidth, stage.clientHeight);
    stage.classList.add("ready");
    schedule();
  } catch {
    dispose();
  }
}
function dispose() {
  scene?.dispose();
  scene = null;
  stage.classList.remove("ready");
}
canvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  dispose();
};
canvas.onwebglcontextrestored = () => {
  loading = false;
  if (visible) init();
};
new IntersectionObserver(
  ([entry], observer) => {
    if (entry.isIntersecting) {
      observer.disconnect();
      init();
    }
  },
  { rootMargin: "500px" },
).observe(stage);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) {
    init();
    schedule();
  }
}).observe(stage);
document.addEventListener("visibilitychange", schedule);
window.addEventListener("pagehide", (e) => {
  if (!e.persisted) dispose();
});
