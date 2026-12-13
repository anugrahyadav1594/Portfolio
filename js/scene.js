import * as T from "./three-0.170.0.js";
import { vertex, fragment } from "./field.js";

// A lane has five anchor points shared by the particles and the network.
const anchor = (lane, i) => (i + 0.13 * lane) / 5;
function connections() {
  const vertices = [];
  for (let i = 0; i < 5; i++)
    for (let lane = 0; lane < 5; lane++) {
      vertices.push(anchor(lane, i), 0, lane, anchor(lane + 1, i), 0, lane + 1);
    }
  const buffer = new T.BufferGeometry();
  buffer.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  return buffer;
}
function geometry(dust, compact) {
  const points = [],
    indices = [],
    length = compact ? 128 : 256,
    across = compact ? 4 : 8;
  for (let lane = 0; lane < 6; lane++) {
    if (dust) {
      for (let i = 0; i < 5; i++) points.push(anchor(lane, i), 0, lane + 6);
      for (let n = 0; n < (compact ? 180 : 660); n++)
        points.push(Math.random(), Math.random() * 2 - 1, lane);
      continue;
    }
    for (let i = 0; i <= length; i++)
      for (let j = 0; j <= across; j++) {
        const n = points.length / 3,
          prev = n - across - 1;
        points.push(i / length, (2 * j) / across - 1, lane);
        if (i && j) indices.push(prev - 1, prev, n, prev - 1, n, n - 1);
      }
  }
  const buffer = new T.BufferGeometry();
  buffer.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  if (!dust) buffer.setIndex(indices);
  return buffer;
}
export function createScene(canvas, context, disc) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true }),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 1, 12000);
  const uniforms = {
    heroFrame: { value: new T.Vector2() },
    chapter: { value: 0 },
    clock: { value: 0 },
    highlight: { value: -1 },
    viewport: { value: new T.Vector2() },
    pixelRatio: { value: 1 },
  };
  let compact = innerWidth < 900,
    limit = 1.6,
    slow = 0,
    distance;
  for (const dust of [false, true]) {
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      defines: dust ? { DUST: 1 } : compact ? { SIMPLE: 1 } : {},
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    material.forceSinglePass = true;
    const mesh = new (dust ? T.Points : T.Mesh)(
      geometry(dust, compact),
      material,
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  const network = new T.LineSegments(
    connections(),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      defines: { EDGES: 1 },
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  network.frustumCulled = false;
  scene.add(network);
  if (disc) scene.add(disc);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const narrow = w < 900 || limit < 0.75;
    if (compact !== narrow) {
      compact = narrow;
      for (const m of scene.children) {
        if (!m.geometry || m === network) continue;
        m.geometry.dispose();
        m.geometry = geometry(m.isPoints, compact);
        if (!m.isPoints) {
          m.material.defines = compact ? { SIMPLE: 1 } : {};
          m.material.needsUpdate = true;
        }
      }
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    distance = h / (2 * Math.tan(Math.PI / 10));
    uniforms.viewport.value.set(w, h);
    const ratio = Math.min(
      devicePixelRatio,
      limit,
      compact ? 1.1 : 1.55,
      Math.sqrt(2500000 / (w * h)),
    );
    uniforms.pixelRatio.value = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }
  resize();
  return {
    resize,
    draw(chapter, clock, x, y, highlight, dt, heroY, heroSize) {
      slow = dt > 42 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 16 && limit > 0.7) {
        limit = Math.max(0.68, uniforms.pixelRatio.value * 0.8);
        slow = 0;
        resize();
      }
      uniforms.heroFrame.value.set(heroY, heroSize);
      uniforms.chapter.value = chapter;
      uniforms.clock.value = clock;
      uniforms.highlight.value = highlight;
      const z = distance * (1 + 0.036 * Math.sin(chapter * Math.PI));
      camera.position.set(x * z * 0.15, y * z * 0.12, z);
      camera.lookAt(0, 0, 0);
      camera.rotateZ(
        0.032 * Math.sin(chapter * 2) + 0.013 * Math.sin(clock * 0.25),
      );
      network.visible = chapter > 2.4 && chapter < 4.6;
      renderer.render(scene, camera);
    },
    dispose() {
      if (disc) scene.remove(disc);
      for (const mesh of scene.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
    },
  };
}
