const panel = document.querySelector("dialog"),
  body = panel.querySelector("article");
function add(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  body.append(node);
  return node;
}
export function show(project, onClose) {
  const {
    category,
    name,
    status,
    shortDescription,
    description,
    technologies,
    role,
    thumbnail,
    accentColor,
  } = project;
  body.replaceChildren();
  panel.style.setProperty("--accent", accentColor);
  add("span", category).className = "label";
  add("h2", name).id = "project-title";
  add("strong", status);
  if (thumbnail) {
    const img = add("img", "");
    img.alt = name + " preview";
    img.src = thumbnail;
  }
  add("h3", shortDescription);
  add("p", description);
  if (role) add("p", "Role · " + role);
  if (technologies?.length)
    add("p", technologies.join("  /  ")).className = "stack";
  for (const [url, text] of [
    [project.liveUrl, "View Live Project"],
    [project.githubUrl, "View Source Code"],
  ]) {
    if (!url) continue;
    try {
      if (new URL(url).protocol !== "https:") continue;
    } catch {
      continue;
    }
    Object.assign(add("a", text + " ↗"), {
      href: url,
      target: "_blank",
      rel: "noopener noreferrer",
      className: "btn",
    });
  }
  panel.onclose = onClose;
  if (!panel.open) panel.showModal();
  else panel.querySelector("button").focus();
  panel.scrollTop = 0;
}
function close() {
  if (panel.classList.contains("closing")) return;
  panel.classList.add("closing");
  Promise.allSettled(panel.getAnimations().map((a) => a.finished)).then(() => {
    panel.close();
    panel.classList.remove("closing");
  });
}
panel.oncancel = (e) => {
  e.preventDefault();
  close();
};
panel.querySelector("button").onclick = close;
panel.onclick = (e) => {
  if (e.target === panel) close();
};
