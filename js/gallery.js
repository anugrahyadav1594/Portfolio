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
// Editorial artwork is decorative, not a product screenshot. The tinted
// surface underneath also covers missing or failed preview assets.
function showcase(card, project, index) {
  const face = add(card, "span", "");
  face.className = "face";
  const cover = add(face, "span", "");
  cover.className = "cover";
  const source = project.thumbnail || project.artwork;
  if (source) {
    const image = add(cover, "img", "");
    image.alt = "";
    image.draggable = false;
    image.onerror = () => image.remove();
    image.src = source;
  }
  if (project.status) add(cover, "small", project.status);
  const number = add(
    cover,
    "span",
    String(index + 1).padStart(2, "0") +
      " / " +
      String(items.length).padStart(2, "0"),
  );
  number.className = "folio";
  number.setAttribute("aria-hidden", "true");
  add(face, "span", project.category).className = "category";
  add(face, "b", project.name);
  add(face, "span", project.shortDescription).className = "description";
  if (project.technologies?.length) {
    const tags = add(face, "span", "");
    tags.className = "tags";
    for (const tag of project.technologies.slice(0, 3)) add(tags, "span", tag);
  }
  const footer = add(face, "span", "");
  footer.className = "card-foot";
  if (project.role) add(footer, "span", project.role);
  const action = add(footer, "strong", "Explore");
  add(action, "span", "↗").setAttribute("aria-hidden", "true");
}
export function gallery(signal, reduced) {
  if (!items.length) {
    galleryRoot.hidden = true;
    return null;
  }
  const dots = [];
  if (items.length === 1) {
    galleryRoot.querySelector(".controls").style.display = "none";
    dialog.querySelector(".switch").style.display = "none";
  }
  const announce = document.querySelector("#announce");
  let pointerOrigin = false,
    restored = null,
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
    showcase(card, p, i);
    card.onclick = (event) => {
      pointerOrigin = event.detail > 0;
      open(i);
    };
    card.onblur = () => {
      restored = null;
    };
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
  // Switching preferences halfway through a turn should leave a complete
  // card in view, particularly on narrow screens.
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches) disc.go(disc.index, true);
    },
    { signal },
  );
  function navigate(i, focus = false) {
    keyboard = focus;
    manual = true;
    disc.go(i, reduced.matches);
    const index = disc.index;
    announce.textContent = `${index + 1} of ${items.length}: ${items[index].name}`;
  }
  function open(i) {
    if (dialog.classList.contains("closing")) return;
    selected = (i + items.length) % items.length;
    keyboard = false;
    manual = false;
    // Keep the exact angular position for a round trip, even on side cards.
    // Only a deliberate change inside the presentation moves the disc.
    if (dialog.open) disc.go(selected, true);
    const card = cards[selected];
    show(items[selected], card, () => {
      if (dialog.open || manual) return;
      disc.hold();
      card.focus({ preventScroll: true });
      // Escape can give a pointer-opened card :focus-visible on return.
      // Keep its focus, but don't mistake restoration for a keyboard hold.
      restored = pointerOrigin ? card : null;
      hover =
        cards[selected].matches(":hover") &&
        matchMedia("(hover:hover)").matches;
    });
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
  return {
    axis: disc.axis,
    tick() {
      const focused = document.activeElement;
      disc.tick(
        hover ||
          touch ||
          (focused !== restored &&
            focused.classList.contains("project") &&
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
