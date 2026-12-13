import * as T from "./three-0.170.0.js";

// Strips share a helical coordinate system. position stores height, transverse
// distance and layer seed rather than world coordinates. Dust uses the same field.
const vertex = `
uniform float time,px;
varying vec3 light;
varying float edge,fade;
void main(){
 float h=position.x, w=position.y, s=position.z;
 float t=time*.32;
 #ifdef DUST
 h=fract(h+t*.065);
 #endif
 float a=s*2.4+h*(16.+sin(s)*3.)+t*(.75+fract(s*.61))*(mod(s,5.)<1.?-1.:1.)+.22*sin(h*12.+s+t);
 float r=(.24+2.12*pow(1.-h,1.65))*(.76+.29*fract(s*.78)+.09*sin(a*2.+t+s));
 float y=(h-.5)*5.5;
 #ifdef DUST
 r*=1.+w*w*1.65;
 #else
 float roll=sin(h*9.+t+s);
 r+=w*.32*roll;
 y+=w*.44*(1.-.46*h);
 a+=w*.25;
 #endif
 vec3 pos=vec3(r*cos(a)+.32*sin(6.*h+.5*t),y+.095*sin(a*2.+s),r*sin(a));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 gl_PointSize=px*(1.4+3.8*fract(s*4.71));
 float k=h+.09*sin(a+s)+.05*sin(t+s);
 vec3 c=mix(vec3(.02,1.,.56),vec3(.01,.81,1.),smoothstep(.0,.2,k));
 c=mix(c,vec3(.09,.18,1.),smoothstep(.2,.46,k));
 c=mix(c,vec3(.69,.14,1.),smoothstep(.42,.66,k));
 c=mix(c,vec3(1.,.13,.66),smoothstep(.67,.88,k));
 light=mix(c,vec3(.33,.9,1.),smoothstep(.86,1.,k));
 edge=w;fade=smoothstep(0.,.095,h)*smoothstep(0.,.115,1.-h)*(.69+.23*sin(a+t)+.16*pos.z);
}`;
const fragment = `varying vec3 light;varying float edge,fade;
void main(){
 #ifdef DUST
 float d=length(gl_PointCoord-.5)*2.;
 gl_FragColor=vec4(light+.32,fade*pow(max(0.,1.-d),2.)*2.);
 #else
 float d=abs(edge);
 float threads=pow(.5+.5*cos(edge*94.),10.)*(1.-smoothstep(.015,.06,fwidth(edge)));
 float glow=exp(-6.*d), core=exp(-95.*d);
 gl_FragColor=vec4(light+.32*core,fade*(1.-d)*(.07+.34*glow+.84*core+.23*threads));
 #endif
}`;
export function createScene(canvas, context, compact) {
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  // Only shade the central field. The orbit can span the full stage.
  canvas.style.inset = "0 auto 0 50%";
  canvas.style.translate = "-50% 0";
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.1, 40);
  const uniforms = { time: { value: 0 }, px: { value: 1 } };
  function layer(dust) {
    const points = [],
      indices = [],
      steps = compact ? 160 : 320;
    if (dust) {
      for (let i = 0; i < (compact ? 950 : 3800); i++)
        points.push(Math.random(), Math.random(), Math.random() * 100);
    } else
      for (let s = 0; s < (compact ? 10 : 16); s++)
        for (let j = 0; j <= steps; j++) {
          const i = points.length / 3;
          points.push(j / steps, -1, s, j / steps, 1, s);
          if (j) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
        }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    if (!dust) geometry.setIndex(indices);
    const mat = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      defines: dust ? { DUST: 1 } : {},
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
    mat.forceSinglePass = true;
    const object = dust
      ? new T.Points(geometry, mat)
      : new T.Mesh(geometry, mat);
    object.frustumCulled = false;
    scene.add(object);
  }
  layer(false);
  layer(true);
  let width,
    height,
    distance,
    slow = 0,
    ratio = Math.min(devicePixelRatio, compact ? 1 : 1.55);
  function resize(w, h) {
    width = w;
    height = h;
    const field = Math.min(w, Math.round(h * 1.45));
    canvas.style.width = field + "px";
    camera.aspect = field / h;
    distance = Math.max(10.6, 8.2 / camera.aspect);
    camera.updateProjectionMatrix();
    uniforms.px.value = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(field, h, false);
  }
  return {
    resize,
    draw(t, x, y, selected, dt) {
      slow = dt > 0.041 ? slow + (dt >= 0.059 ? 3 : 1) : Math.max(0, slow - 1);
      if (ratio > 0.65 && slow > 24) {
        ratio = Math.max(0.62, ratio * 0.75);
        slow = 0;
        resize(width, height);
      }
      uniforms.time.value = t;
      camera.position.set(x * 1.35, 1 + y, distance - selected * 0.68);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.children.forEach((o) => {
        o.geometry.dispose();
        o.material.dispose();
      });
      renderer.dispose();
    },
  };
}
