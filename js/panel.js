const panel = document.querySelector("dialog");
const body = panel.querySelector("article");
const dismiss = panel.querySelector("button");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let source;

function add(parent, tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

function present(project) {
  body.replaceChildren();
  panel.style.setProperty("--accent", project.accentColor);
  const identity = add(body, "div");
  identity.className = "identity";
  add(identity, "span", project.category).className = "label";
  add(identity, "h2", project.name).id = "project-title";

  const visual = add(body, "figure");
  const image = project.thumbnail || project.artwork;
  if (image) {
    const img = add(visual, "img");
    img.alt = project.thumbnail ? project.name + " preview" : "";
    img.onerror = () => img.remove();
    img.src = image;
  }
  const meta = add(visual, "figcaption");
  for (const [key, value] of [
    ["Status", project.status],
    ["Role", project.role],
  ]) {
    if (!value) continue;
    const item = add(meta, "div");
    add(item, "span", key);
    add(item, "strong", value);
  }
  const copy = add(body, "div");
  copy.className = "overview";
  add(copy, "p", project.shortDescription);
  add(copy, "p", project.description);
  if (project.technologies?.length) {
    add(copy, "h3", "Technology stack");
    const stack = add(copy, "ul");
    for (const tech of project.technologies) add(stack, "li", tech);
  }
  const links = add(copy, "div");
  links.className = "case-links";
  for (const [url, text] of [
    [project.liveUrl, "Live project"],
    [project.githubUrl, "Source code"],
  ]) {
    if (!url) continue;
    try {
      if (new URL(url).protocol !== "https:") continue;
    } catch {
      continue;
    }
    Object.assign(add(links, "a", text + " ↗"), {
      href: url,
      target: "_blank",
      rel: "noopener noreferrer",
      className: "btn",
    });
  }
}

// Map the centered dialog back onto the projected bounds of the actual card.
// Measure again on exit: the viewport or selected project may have changed.
function cardTransform() {
  const rect = source.getBoundingClientRect();
  const x = rect.left + rect.width / 2 - innerWidth / 2;
  const y = rect.top + rect.height / 2 - innerHeight / 2;
  return `translate(${x}px,${y}px) scale(${rect.width / panel.offsetWidth},${rect.height / panel.offsetHeight})`;
}
export function show(project, card, onClose) {
  if (panel.classList.contains("closing")) return;
  const entering = !panel.open;
  source = card;
  present(project);
  panel.onclose = onClose;
  if (entering) panel.showModal();
  dismiss.focus({ preventScroll: true });
  body.scrollTop = 0;
  if (reduced.matches) return;
  const easing = "cubic-bezier(.2,.75,.25,1)";
  if (entering)
    panel.animate(
      [
        { transform: cardTransform(), opacity: 0.35 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 490, easing },
    );
  const parts = body.querySelectorAll(".identity,.overview > *,figcaption");
  parts.forEach((node, i) =>
    node.animate(
      [
        { opacity: 0, transform: "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 310,
        delay: (entering ? 125 : 0) + i * 32,
        easing,
        fill: "backwards",
      },
    ),
  );
}
async function close() {
  if (!panel.open || panel.classList.contains("closing")) return;
  panel.classList.add("closing");
  if (!reduced.matches) {
    const exit = panel.animate(
      [
        {
          transform: getComputedStyle(panel).transform,
          opacity: getComputedStyle(panel).opacity,
        },
        { transform: cardTransform(), opacity: 0 },
      ],
      { duration: 330, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards" },
    );
    await exit.finished.catch(() => {});
    exit.cancel();
  }
  panel.close();
  panel.classList.remove("closing");
}
panel.oncancel = (e) => {
  e.preventDefault();
  close();
};
dismiss.onclick = close;
panel.onclick = (e) => {
  if (e.target === panel) close();
};
