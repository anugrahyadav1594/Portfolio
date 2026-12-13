import { createDisc } from "./disc.js";
import { projects } from "../projects.js";
import { show } from "./panel.js";
const items = projects.filter((p) => p.published !== false);
const stage = document.querySelector("#stage"),
  galleryRoot = document.querySelector("#gallery"),
  dialog = document.querySelector("dialog");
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
export function gallery(signal, reduced) {
  if (!items.length) {
    galleryRoot.hidden = true;
    return null;
  }
  const dots = [],
    toggle = document.querySelector("#rotation");
  if (items.length === 1) {
    galleryRoot.querySelector(".controls").style.display = "none";
    dialog.querySelector(".switch").style.display = "none";
  }
  const announce = document.querySelector("#announce");
  let paused = false,
    hover = false,
    touch = null,
    selected = 0,
    keyboard = false,
    manual = false;
  const cards = items.map((p, i) => {
    const card = add(stage, "button", "");
    card.className = "project";
    card.dataset.projectId = p.id;
    card.style.setProperty("--tone", p.accentColor);
    card.setAttribute("aria-haspopup", "dialog");
    const face = add(card, "span", "");
    face.className = "face";
    const top = add(face, "small", p.status);
    add(
      top,
      "span",
      String(i + 1).padStart(2, "0") +
        " / " +
        String(items.length).padStart(2, "0"),
    );
    if (p.thumbnail) {
      const img = add(face, "img", "");
      img.src = p.thumbnail;
      img.alt = "";
    } else face.append(contours(i));
    add(face, "b", p.name);
    add(face, "span", p.shortDescription).className = "description";
    const tags = add(face, "span", "");
    tags.className = "tags";
    for (const tag of p.technologies?.slice(0, 3) || [p.category])
      add(tags, "span", tag);
    const action = add(face, "strong", "View project");
    add(action, "span", "↗");
    card.onclick = () => open(i);
    card.onpointerenter = (e) => {
      if (e.pointerType === "mouse") hover = true;
    };
    card.onpointerleave = (e) => {
      if (e.pointerType === "mouse") {
        hover = false;
        disc.hold(0.45);
      }
    };
    const dot = add(document.querySelector("#dots"), "button", "");
    dot.setAttribute("aria-label", "Select " + p.name);
    dot.onclick = () => navigate(i);
    dots.push(dot);
    return card;
  });
  function front(index) {
    cards.forEach((card, i) => {
      card.classList.toggle("front", i === index);
      card.tabIndex = i === index ? 0 : -1;
      dots[i].setAttribute("aria-pressed", String(i === index));
    });
  }
  const disc = createDisc(stage, cards, front, signal);
  function navigate(i, focus = false) {
    keyboard = focus;
    manual = true;
    disc.go(i, reduced.matches);
    const index = disc.index;
    announce.textContent = `${index + 1} of ${items.length}: ${items[index].name}`;
  }
  function open(i) {
    selected = (i + items.length) % items.length;
    keyboard = false;
    manual = false;
    show(items[selected], () => {
      if (dialog.open || selected !== disc.index) return;
      disc.hold();
      cards[selected].focus({ preventScroll: true });
      hover =
        cards[selected].matches(":hover") &&
        matchMedia("(hover:hover)").matches;
    });
    disc.go(selected, true);
  }
  document.querySelector("#prev").onclick = () => navigate(disc.index - 1);
  document.querySelector("#next").onclick = () => navigate(disc.index + 1);
  dialog
    .querySelectorAll(".switch button")
    .forEach((btn, i) => (btn.onclick = () => open(selected + (i ? 1 : -1))));
  for (const node of [dialog, galleryRoot])
    node.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      if (node === dialog) open(selected + dir);
      else navigate(disc.index + dir, true);
    };
  stage.ontouchstart = (e) => (touch = e.touches[0]);
  stage.ontouchcancel = () => (touch = null);
  stage.ontouchend = (e) => {
    if (!touch) return;
    const end = e.changedTouches[0],
      dx = end.clientX - touch.clientX,
      dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (e.cancelable) e.preventDefault();
      navigate(disc.index + (dx < 0 ? 1 : -1));
    }
  };
  function reset() {
    toggle.hidden = reduced.matches;
    toggle.setAttribute(
      "aria-label",
      paused ? "Resume rotation" : "Pause rotation",
    );
    toggle.classList.toggle("paused", paused);
  }
  toggle.onclick = () => {
    paused = !paused;
    disc.hold(0);
    reset();
  };
  reset();
  reduced.addEventListener("change", reset, { signal });
  return {
    axis: disc.axis,
    tick(stopped) {
      const focused = document.activeElement;
      disc.tick(
        paused ||
          stopped ||
          hover ||
          touch ||
          (focused.classList.contains("project") &&
            focused.matches(":focus-visible")),
        reduced.matches,
      );
      if (manual && disc.settled) {
        manual = false;
        if (keyboard) cards[disc.index].focus({ preventScroll: true });
      }
    },
  };
}
