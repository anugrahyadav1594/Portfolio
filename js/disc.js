import { Group, Object3D, MathUtils } from "./three-0.170.0.js";

const TAU = 2 * Math.PI;
// Distances are CSS pixels. Radius is a preferred size; the chord calculation
// below expands the drum for larger registries without changing the angles.
const config = {
  secondsPerCard: 10,
  resumeDelay: 2.8,
  desktop: {
    width: 392,
    height: 432,
    gap: 58,
    radius: 530,
    y: 20,
    perspective: 2600,
    tilt: 0.14,
  },
  tablet: {
    width: 338,
    height: 424,
    gap: 26,
    radius: 385,
    y: 16,
    perspective: 2100,
    tilt: 0.13,
  },
  phone: {
    width: 325,
    height: 410,
    gap: 12,
    radius: 240,
    y: 4,
    perspective: 1900,
    tilt: 0.05,
  },
};

// Three scene nodes carry the transforms. HTML faces use the same matrices
// in a CSS perspective viewport so text, focus rings and clicks stay native.
export function createDisc(stage, cards, onFront, signal) {
  const axis = new Group(),
    rotor = new Group();
  axis.add(rotor);
  const count = cards.length,
    pitch = TAU / count;
  const slots = cards.map((card, i) => {
    const node = new Object3D();
    node.name = card.dataset.projectId;
    node.rotation.y = i * pitch;
    rotor.add(node);
    return node;
  });
  const wrap = (n) => MathUtils.euclideanModulo(n, count);
  let last = 0;
  let phase = 0,
    target = null,
    front = -1,
    wait = 0,
    speed = 0,
    phone = false,
    visible = false;
  function draw() {
    rotor.rotation.y = -phase * pitch;
    axis.updateMatrixWorld(true);
    for (let i = 0; i < count; i++) {
      const card = cards[i],
        m = slots[i].matrixWorld.elements;
      const facing = m[10];
      const light = MathUtils.smoothstep(facing, -0.1, 1);
      // Keep the mount radial; tilt just the printed face toward the viewer
      // near the sides to compensate for perspective foreshortening.
      const depth =
        MathUtils.smoothstep(facing, -0.15, 0.35) * (0.62 + 0.38 * light);
      const correction = -m[8] * 0.56;
      const back = facing < -0.15;
      if (card.classList.contains("back") !== back)
        card.classList.toggle("back", back);
      card.style.transform = `matrix3d(${m.join(",")}) rotateY(${correction}rad)`;
      card.style.opacity = String(
        back ? 0.3 * MathUtils.smoothstep(-facing, 0.15, 0.6) : depth,
      );
      const z = String(Math.round(100 + 50 * facing));
      if (card.style.zIndex !== z) card.style.zIndex = z;
      const inactive = facing < 0.2;
      if (card.inert !== inactive) card.inert = inactive;
    }
    const nearest = wrap(Math.round(phase));
    if (nearest !== front) {
      front = nearest;
      onFront(front);
    }
  }
  function layout() {
    const w = stage.clientWidth;
    phone = w <= 700;
    const cfg = phone
      ? config.phone
      : w < 1120
        ? config.tablet
        : config.desktop;
    const width = Math.min(cfg.width, w * 0.81),
      height = cfg.height;
    const chord =
      (width + cfg.gap) / (2 * Math.sin(Math.PI / Math.max(2, count)));
    const radius =
      count === 1 ? 0 : Math.max(chord, Math.min(cfg.radius, w * 0.39));
    stage.style.setProperty("--width", width + "px");
    stage.style.setProperty("--height", height + "px");
    stage.style.perspective = cfg.perspective + "px";
    axis.position.set(
      0,
      cfg.y - radius * Math.sin(cfg.tilt),
      -radius * Math.cos(cfg.tilt),
    );
    axis.rotation.x = -cfg.tilt;
    slots.forEach((node) =>
      node.position.set(
        Math.sin(node.rotation.y) * radius,
        0,
        Math.cos(node.rotation.y) * radius,
      ),
    );
    draw();
  }
  document.addEventListener("visibilitychange", () => (last = 0), { signal });
  const resize = new ResizeObserver(layout);
  resize.observe(stage);
  layout();
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.45;
      last = 0;
      if (!visible) speed = 0;
    },
    { threshold: [0, 0.45] },
  );
  observer.observe(stage);
  signal.addEventListener("abort", () => {
    resize.disconnect();
    observer.disconnect();
    rotor.clear();
    axis.clear();
  });
  function hold(delay = config.resumeDelay) {
    wait = delay === 0 ? 0 : Math.max(wait, delay);
    speed = 0;
    last = 0;
  }
  function go(index, instant = false) {
    hold();
    target = wrap(index);
    if (instant) {
      phase = target;
      target = null;
      draw();
    }
  }
  function tick(blocked, reduced) {
    if (!visible && target === null) return;
    // GSAP can compress large frame gaps. Use real elapsed time so slow GPUs
    // maintain the same angular speed, resetting on visibility changes.
    const now = performance.now();
    const dt = last ? Math.min(1, (now - last) / 1000) : 0;
    last = now;
    if (target !== null) {
      const delta = wrap(target - phase + count / 2) - count / 2;
      if (reduced || Math.abs(delta) < 0.001) {
        phase = target;
        target = null;
      } else phase = wrap(phase + delta * (1 - Math.exp(-dt * 8)));
      draw();
      return;
    }
    if (blocked || reduced || count < 2) {
      speed = 0;
      return;
    }
    if (wait > 0) {
      wait -= dt;
      return;
    }
    // Exact integral of the exponentially eased velocity over this frame.
    const nextSpeed = MathUtils.damp(speed, 1, 3, dt);
    const travel = (dt - (nextSpeed - speed) / 3) / config.secondsPerCard;
    speed = nextSpeed;
    // On small screens spend most of each cycle near a readable face.
    if (phone) {
      const cycle = Math.floor(phase),
        fraction = phase - cycle;
      const u = 0.5 + Math.tan((2 * fraction - 1) * Math.atan(12)) / 24;
      const next = u + travel;
      phase = wrap(
        cycle +
          Math.floor(next) +
          0.5 +
          Math.atan(((next % 1) - 0.5) * 24) / (2 * Math.atan(12)),
      );
    } else phase = wrap(phase + travel);
    draw();
  }
  return {
    tick,
    go,
    hold,
    get settled() {
      return target === null;
    },
    get index() {
      return target ?? front;
    },
    axis,
  };
}
