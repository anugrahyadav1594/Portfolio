import * as T from "./three-0.170.0.js";
import { vertex, fragment } from "./field.js";
import { bundles, rows, filamentGeometry, connections } from "./filaments.js";
import { tracerGeometry } from "./tracers.js";

export function createScene(canvas, context, disc) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 1, 12000);
  const uniforms = {
    heroFrame: { value: new T.Vector2() },
    dock: { value: new T.Vector2() },
    journey: { value: new T.Vector4() },
    marks: { value: null },
    core: { value: new T.Vector2() },
    chapter: { value: 0 },
    clock: { value: 0 },
    highlights: { value: new Float32Array(bundles) },
    viewport: { value: new T.Vector2() },
    pixelRatio: { value: 1 },
    pointer: { value: new T.Vector2() },
    influence: { value: 0 },
    detail: { value: 0 },
  };
  function layer(Type, geometry, defines) {
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      defines,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    material.forceSinglePass = true;
    const object = new Type(geometry, material);
    object.frustumCulled = false;
    scene.add(object);
    return object;
  }
  const threads = layer(
    T.Mesh,
    filamentGeometry(innerWidth <= 700 ? 168 : 256),
    {},
  );
  const dust = layer(T.Points, tracerGeometry(), { DUST: 1 });
  const network = layer(T.LineSegments, connections(), { EDGES: 1 });
  if (disc) scene.add(disc);
  let targetRows = rows,
    tier = 0,
    distance,
    limit = 1.55,
    slow = 0;
  let quality = rows;
  function density(detail) {
    // Fade a row before dropping it from both draws. No new geometry or
    // buffer uploads, even when frame pressure changes the quality tier.
    uniforms.detail.value = detail;
    const count = Math.ceil(detail);
    threads.geometry.instanceCount = count * bundles;
    dust.geometry.setDrawRange(0, dust.geometry.userData.counts[count - 1]);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const full = w <= 700 ? 6 : w < 1120 ? 10 : rows;
    targetRows = Math.max(5, Math.round(full * (1 - tier * 0.22)));
    quality = Math.min(full, quality);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distance = h / (2 * Math.tan(Math.PI / 10));
    uniforms.viewport.value.set(w, h);
    const ratio = Math.min(
      devicePixelRatio,
      limit,
      w <= 700 ? 1.2 : 1.55,
      Math.sqrt(2500000 / (w * h)),
    );
    uniforms.pixelRatio.value = ratio;
    renderer.setDrawingBufferSize(w, h, ratio);
  }
  resize();
  quality = targetRows;
  return {
    resize,
    draw(frame) {
      const {
        chapter,
        clock,
        x,
        y,
        highlight,
        deltaMs,
        elapsed,
        heroY,
        heroSize,
        influence,
        still,
      } = frame;
      // Adapt only on sustained frame pressure, never on occasional stills.
      slow = !still && deltaMs > 46 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 14 && tier < 2) {
        tier++;
        limit = Math.max(0.72, uniforms.pixelRatio.value * 0.83);
        slow = 0;
        resize();
      }
      const detail = quality;
      if (detail !== targetRows) {
        const step = Math.min(0.55, elapsed * 4);
        quality = still
          ? targetRows
          : detail + Math.max(-step, Math.min(step, targetRows - detail));
      }
      // Land inside each content gutter before the section reaches the
      // middle of the viewport. Fade surplus rows before reducing both draws.
      const dock = uniforms.dock.value;
      dock.set(
        1 - T.MathUtils.smoothstep(Math.abs(chapter - 2), 0.04, 0.86),
        1 - T.MathUtils.smoothstep(Math.abs(chapter - 4), 0.04, 0.86),
      );
      const cap = uniforms.viewport.value.x <= 700 ? 2 : 5;
      const visibleRows = T.MathUtils.lerp(quality, cap, dock.x + dock.y);
      if (visibleRows !== uniforms.detail.value) density(visibleRows);
      const { layout, middle } = frame;
      uniforms.journey.value.set(
        layout.rail,
        middle - layout.top,
        layout.length,
        layout.span,
      );
      uniforms.marks.value = layout.marks;
      uniforms.core.value.set(middle - layout.core, layout.radius);
      uniforms.heroFrame.value.set(heroY, heroSize);
      uniforms.chapter.value = chapter;
      uniforms.clock.value = clock;
      const ease = still ? 1 : 1 - Math.exp(-elapsed * 9);
      const lights = uniforms.highlights.value;
      for (let i = 0; i < bundles; i++)
        lights[i] += (Number(i === highlight) - lights[i]) * ease;
      uniforms.pointer.value.set(x, -y);
      uniforms.influence.value = influence;
      const z = distance * (1 + 0.03 * Math.sin(chapter * Math.PI));
      camera.position.set(x * z * 0.105, y * z * 0.085, z);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(
        0.027 * Math.sin(chapter * 2) + 0.012 * Math.sin(clock * 0.128),
      );
      network.visible = chapter > 2 && chapter < 5;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const object of [threads, dust, network]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      scene.clear();
      renderer.dispose();
    },
  };
}
