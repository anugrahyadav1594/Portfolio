import { projects } from "../projects.js";
import { show } from "./panel.js";
const items = projects.filter((p) => p.published !== false);
const stage = document.querySelector("#stage"),
  gallery = document.querySelector("#gallery"),
  dialog = document.querySelector("dialog");
let selected = 0;
function add(parent, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
// Generate a different contour study for each entry, without storing previews.
function contours(index) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 360 108");
  svg.setAttribute("aria-hidden", "true");
  for (let j = 0; j < 26; j++) {
    const path = document.createElementNS(svg.namespaceURI, "path");
    let d = "";
    for (let x = 0; x <= 360; x += 4) {
      const a = x / 55 + index * 2 + j * 0.064;
      d += `${x ? "L" : "M"}${x} ${(34 + 1.7 * j + 19 * Math.sin(a) + 10 * Math.sin(2 * a + j * 0.05)).toFixed(1)}`;
    }
    path.setAttribute("d", d);
    path.setAttribute("opacity", 0.32 + j * 0.023);
    svg.append(path);
  }
  return svg;
}
const dots = [];
const cards = items.map((p, i) => {
  const card = add(stage, "button", "");
  card.className = "project";
  card.style.setProperty("--tone", p.accentColor);
  card.setAttribute("aria-haspopup", "dialog");
  add(card, "small", String(i + 1).padStart(2, "0") + "  /  " + p.status);
  card.append(contours(i));
  add(card, "b", p.name);
  add(card, "span", p.shortDescription);
  add(
    card,
    "span",
    (p.technologies?.slice(0, 3) || [p.category]).join("  ·  "),
  ).className = "tags";
  add(card, "strong", "View project  ↗");
  card.onclick = () => open(i);
  const dot = add(document.querySelector("#dots"), "button", "");
  dot.setAttribute("aria-label", "Select " + p.name);
  dot.onclick = () => select(i);
  dots.push(dot);
  return card;
});
function select(i, focus = false) {
  const n = items.length;
  selected = (i + n) % n;
  cards.forEach((card, j) => {
    const d = ((j - selected + n + Math.floor(n / 2)) % n) - Math.floor(n / 2);
    card.style.setProperty("--slot", Math.max(-2, Math.min(2, d)));
    card.style.setProperty("--depth", Math.min(2, Math.abs(d)));
    card.classList.toggle("front", !d);
    card.classList.toggle("far", Math.abs(d) > 1);
    card.inert = Math.abs(d) > 1;
    card.tabIndex = d ? -1 : 0;
    dots[j].setAttribute("aria-pressed", String(!d));
  });
  document.querySelector("#announce").textContent =
    `${selected + 1} of ${n}: ${items[selected].name}`;
  if (focus) cards[selected].focus({ preventScroll: true });
}
function open(i) {
  select(i);
  show(items[selected], () => cards[selected].focus({ preventScroll: true }));
}
const step = (dir) => select(selected + dir);
document.querySelector("#prev").onclick = () => step(-1);
document.querySelector("#next").onclick = () => step(1);
dialog
  .querySelectorAll(".switch button")
  .forEach((btn, i) => (btn.onclick = () => open(selected + (i ? 1 : -1))));
for (const node of [dialog, gallery])
  node.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const next = selected + (e.key === "ArrowLeft" ? -1 : 1);
    if (node === dialog) open(next);
    else select(next, true);
  };
let start;
stage.ontouchstart = (e) => (start = e.touches[0]);
stage.ontouchend = (e) => {
  const end = e.changedTouches[0],
    dx = end.clientX - start.clientX;
  if (
    Math.abs(dx) > 40 &&
    Math.abs(dx) > Math.abs(end.clientY - start.clientY)
  ) {
    e.preventDefault();
    step(dx < 0 ? 1 : -1);
  }
};
select(0);
