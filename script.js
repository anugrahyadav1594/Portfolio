import "./js/orbit.js";
const $ = (s) => document.querySelector(s),
  motion = matchMedia("(prefers-reduced-motion: reduce)");
$("#year").textContent = new Date().getFullYear();
const menu = $("#menu"),
  links = [...document.querySelectorAll("#links a")];
const isOpen = () => menu.getAttribute("aria-expanded") === "true";
const close = () => menu.setAttribute("aria-expanded", "false");
menu.onclick = () => menu.setAttribute("aria-expanded", String(!isOpen()));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) close();
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("nav")) close();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isOpen()) {
    close();
    menu.focus();
  }
});
const sections = links.map((link) => $(link.hash)),
  milestones = [...document.querySelectorAll(".timeline article")];
function scrollState() {
  const total = document.documentElement.scrollHeight - innerHeight;
  $("#progress").style.width = `${(100 * scrollY) / total}%`;
  const active =
    scrollY >= total - 2
      ? links.length - 1
      : sections.findLastIndex(
          (s) => s.getBoundingClientRect().top < innerHeight * 0.4,
        );
  links.forEach((link, i) => {
    if (i === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
  const step = Math.max(
    0,
    milestones.findLastIndex(
      (el) => el.getBoundingClientRect().top < innerHeight * 0.5,
    ),
  );
  milestones.forEach((el, i) => el.classList.toggle("active", step === i));
}
scrollState();
window.addEventListener("scroll", scrollState, { passive: true });
window.addEventListener("resize", () => {
  close();
  scrollState();
});
const reveals = new IntersectionObserver((entries) => {
  for (const entry of entries)
    if (entry.isIntersecting) {
      entry.target.classList.add("reveal");
      reveals.unobserve(entry.target);
    }
});
document
  .querySelectorAll("h2,.row,.timeline article,.tools")
  .forEach((el) => reveals.observe(el));
const hero = $("#home"),
  art = $("#art"),
  role = $("#role"),
  words = [
    "Startup Founder",
    "Product Designer",
    "Software Engineer",
    "Student",
  ];
let index = 0,
  timer,
  visible = false;
function type() {
  const next = words[(index + 1) % words.length];
  let remaining = words[index].length;
  function tick() {
    remaining--;
    role.textContent =
      remaining > 0
        ? words[index].slice(0, remaining)
        : next.slice(0, -remaining);
    if (-remaining === next.length) {
      index = (index + 1) % words.length;
      timer = setTimeout(type, 3200);
    } else timer = setTimeout(tick, remaining > 0 ? 38 : 75);
  }
  tick();
}
function update() {
  clearTimeout(timer);
  role.textContent = words[index];
  const playing = visible && !motion.matches && !document.hidden;
  if (playing) timer = setTimeout(type, 3200);
  else art.style.transform = "";
  art.firstElementChild.style.animationPlayState = playing
    ? "running"
    : "paused";
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  update();
}).observe(hero);
document.addEventListener("visibilitychange", update);
motion.onchange = update;
hero.onpointermove = (e) => {
  if (!motion.matches && e.pointerType === "mouse")
    art.style.transform = `rotateY(${(e.clientX / innerWidth - 0.5) * 18}deg) translate(${(e.clientX / innerWidth - 0.5) * 26}px,${(e.clientY / innerHeight - 0.5) * 24}px)`;
};
hero.onpointerleave = () => (art.style.transform = "");
for (const button of document.querySelectorAll(".primary")) {
  button.onpointermove = (e) => {
    if (e.pointerType !== "mouse" || motion.matches) return;
    const r = button.getBoundingClientRect();
    button.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.08}px,${(e.clientY - r.top - r.height / 2) * 0.13}px)`;
  };
  button.onpointerleave = () => (button.style.transform = "");
}
// Draw a sparse sky once per resize. Continuous particles belong to the spiral.
const canvas = $("#stars"),
  ctx = canvas.getContext("2d");
new ResizeObserver(() => {
  const d = Math.min(devicePixelRatio, 2),
    w = hero.clientWidth,
    h = hero.clientHeight;
  canvas.width = w * d;
  canvas.height = h * d;
  ctx.scale(d, d);
  for (let i = 0; i < (w * h) / 2250; i++) {
    const x = Math.random() * w,
      y = Math.random() * h,
      r = Math.random() ** 5 * 1.2 + 0.32;
    ctx.fillStyle = ["#a9afff", "#a9dbff", "#d9b5ff"][i % 3];
    ctx.globalAlpha = (0.24 + Math.random() * 0.62) * (x < w * 0.42 ? 0.48 : 1);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
}).observe(hero);
