import "./js/gallery.js";
import { motion, state } from "./js/motion.js";
const $ = (s) => document.querySelector(s),
  lifecycle = new AbortController(),
  { signal } = lifecycle;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
$("#year").textContent = new Date().getFullYear();
const menu = $("#menu"),
  links = [...document.querySelectorAll("#links a")],
  indicator = $("#links i");
const isOpen = () => menu.getAttribute("aria-expanded") === "true";
const close = () => menu.setAttribute("aria-expanded", "false");
menu.onclick = () => menu.setAttribute("aria-expanded", String(!isOpen()));
document.addEventListener(
  "click",
  (e) => {
    if (!menu.contains(e.target)) close();
  },
  { signal },
);
document.addEventListener(
  "focusin",
  (e) => {
    if (!e.target.closest("nav")) close();
  },
  { signal },
);
window.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && isOpen()) {
      close();
      menu.focus();
    }
  },
  { signal },
);
function position() {
  const current = $("#links [aria-current]");
  if (current) {
    indicator.style.transform = `translateX(${current.offsetLeft}px)`;
    indicator.style.width = current.offsetWidth + "px";
  }
}
const observer = new ResizeObserver(position);
observer.observe($("#links"));
motion((index) => {
  links.forEach((a, i) => {
    if (i === index) a.setAttribute("aria-current", "location");
    else a.removeAttribute("aria-current");
  });
  position();
}, signal);
let timer,
  visible = false,
  index = 0;
const roles = [
  "Startup Founder",
  "Product Designer",
  "Software Engineer",
  "Student",
];
function type() {
  const role = $("#role"),
    next = roles[(index + 1) % roles.length];
  let remaining = roles[index].length;
  function tick() {
    remaining--;
    role.textContent =
      remaining > 0
        ? roles[index].slice(0, remaining)
        : next.slice(0, -remaining);
    if (-remaining === next.length) {
      index = (index + 1) % roles.length;
      update();
    } else timer = setTimeout(tick, remaining > 0 ? 38 : 75);
  }
  tick();
}
function update() {
  clearTimeout(timer);
  $("#role").textContent = roles[index];
  if (visible && !reduced.matches && !state.paused && !document.hidden)
    timer = setTimeout(type, 3200);
}
const heroObserver = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  update();
});
heroObserver.observe($("#home"));
document.addEventListener("visibilitychange", update, { signal });
reduced.addEventListener("change", update, { signal });
$("#pause").addEventListener("click", update, { signal });
for (const button of document.querySelectorAll(".primary")) {
  button.onpointermove = (e) => {
    if (e.pointerType !== "mouse" || reduced.matches || state.paused) return;
    const r = button.getBoundingClientRect();
    button.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.08}px,${(e.clientY - r.top - r.height / 2) * 0.13}px)`;
  };
  button.onpointerleave = () => (button.style.transform = "");
}
window.addEventListener(
  "pagehide",
  (e) => {
    if (!e.persisted) {
      lifecycle.abort();
      clearTimeout(timer);
      observer.disconnect();
      heroObserver.disconnect();
    }
  },
  { signal },
);
