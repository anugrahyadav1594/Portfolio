// Shared by the filament, tracer and network vertex shaders. Each sample is a
// point on one of six bundles. u is arc phase, not a screen-space coordinate.
export const curves = `
uniform vec2 viewport, heroFrame, pointer;
uniform float chapter, clock, pixelRatio, influence;
uniform float highlights[6];
uniform vec4 journey; // rail x, start y, path length, usable width
uniform vec2 core; // center y, orbital radius
uniform float marks[6];

// Settle into the measured pocket before the content reaches center stage.
uniform vec2 dock;
const float tau=6.28318530718;

// Quintic value noise: continuous velocity and acceleration at cell boundaries.
float hash(float i){
  float n=fract(i*.1031);
  n*=n+33.33;
  return fract(n*(n+n));
}
float noise1(float x){
  float i=floor(x), f=fract(x);
  float s=f*f*f*(f*(f*6.-15.)+10.);
  return mix(hash(i),hash(i+1.),s)*2.-1.;
}
float weight(float section){return 1.-smoothstep(0.,1.,abs(chapter-section));}

// Each bundle winds around a common spine. The low-frequency envelope
// gathers the threads at the waist and spreads the lobes out in depth.
vec3 crossSection(float a, vec4 strand){
  float lane=strand.x, azimuth=lane*tau/6.;
  float swell=noise1(clock*.135+1.22*sin(a+.3)+.43*cos(2.*a));
  swell+=.23*noise1(clock*.28+1.5*cos(2.*a-clock*.15)+8.);
  float roll=a+.55+.50*sin(a-clock*.154)+.34*swell;
  float bundle=azimuth+roll+.21*sin(a*2.-clock*.23+azimuth);
  float fibre=strand.z+roll+.37*sin(2.*a+azimuth+clock*.17);
  float spread=.81-.29*cos(2.*a-.31);
  vec2 offset=.076*vec2(cos(bundle),sin(bundle));
  offset+=strand.y*vec2(cos(fibre),sin(fibre));
  offset*=spread*(1.+.14*swell);
  return vec3(offset,swell);
}

vec3 pose(int section,float a,float lane,vec3 off){
  float shortSide=min(viewport.x,viewport.y);
  float k=lane-2.5;
  bool phone=viewport.x<=700.;
  float x=off.x, z=off.y, drift=off.z;
  if(section==0){
    // A tilted figure eight with a deep overpass. Use a smooth cross-axis
    // instead of a unit normal to avoid pinching on the two tight turns.
    float b=a+.039*drift;
    float s=sin(b), c=cos(b), fold=2.*b+.16;
    vec2 spine=vec2(.344*s-.023*sin(3.*b),.231*sin(fold)+.158*s);
    vec2 normal=vec2(1.63*s*s-.83,.88*c);
    spine+=normal*x+vec2(.021*drift,.014*sin(b+clock*.119)+.009*drift);
    float size=phone?heroFrame.y:min(viewport.x*.496,viewport.y*.824);
    vec2 center=phone?vec2(0.,heroFrame.x):vec2(.222,-.015);
    return vec3(center*viewport+size*spine,size*(.146*c+.72*z+.028*drift));
  }
  if(section==1){
    float rise=sin(a*1.26+.34*k+clock*.105);
    return vec3((a/tau*1.4-.7)*viewport.x,(-.17+.068*k+.14*rise+.55*x+.04*drift)*shortSide,(.12*cos(a)+z)*shortSide);
  }
  if(section==2){
    float u=a/tau;
    float gate=0.;
    for(int i=0;i<6;i++){
      float d=(u-marks[i])*journey.z;
      gate+=exp(-d*d/(phone?2300.:2200.));
    }
    // Narrow near each marker, then release into a soft, asymmetric bow.
    float bend=.41+.12*sin(2.2*a+.12*clock)+.035*drift;
    float spread=.068*k+.48*x+.035*sin(3.*a+lane+.1*clock);
    float inset=mix(max(.04,bend+spread),.16+.06*cos(2.*a)+.021*k+.22*x,gate);
    return vec3(journey.x-(phone?13.:21.)-journey.w*inset,journey.y-u*journey.z,
                journey.w*(.21*cos(2.*a+.65*k)+z));
  }
  if(section==3){
    float r=.29+.21*x;
    return vec3((r*cos(a)+.22)*viewport.x,(.118*k+.115*sin(a)+.065*cos(a)+.12*z)*viewport.y,(r*sin(a)+z)*shortSide);
  }
  if(section==4){
    // Three inclined outer orbits, two inner ones and a tight polar loop.
    float theta=a+lane*.72+clock*(.046+.008*lane);
    float tilt=.32+lane*1.047+.16*sin(clock*(.081+.009*lane)+lane);
    float ratio=.36+.105*cos(lane*2.+clock*.102);
    float r=(lane<3.?.93:lane<5.?.57:.19)+.48*x+.025*drift;
    vec2 ellipse=r*vec2(cos(theta),ratio*sin(theta));
    vec2 orbit=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*ellipse;
    return vec3(orbit*core.y+vec2(0.,core.x),core.y*(r*sin(theta)*.76+z));
  }
  if(section==5){
    // Keep a clear central window for the HTML faces of the rotating disc.
    return vec3(.68*cos(a)*viewport.x,((.253+.017*k)*sin(a)+.17*x-.075)*viewport.y,(.14*sin(a)+.55*z)*shortSide);
  }
  float radius=.422+.006*k+.25*x+.012*drift;
  return vec3(radius*cos(a),radius*sin(a),.095*cos(2.*a+.22*k)+.32*z)*shortSide;
}
vec4 projectThread(float u, vec4 strand){
  float a=u*tau;
  int index=int(chapter);
  vec3 p;
  if(index==0){
    // Put the seam on the rear crossing, not the front bridge. The left
    // and right arcs now correspond to the left and right open half-paths.
    float t=chapter;
    float q=(u-.5)*tau;
    // Unwind both returns before fanning out into the six lanes. Rotate
    // the shared cross-section continuously rather than blending opposed
    // offsets (which would pinch the strands together midway).
    float arc=q*(1.-.68*t);
    float fan=smoothstep(.08,.91,t);
    vec3 offset=crossSection(mix(q,a,t),strand);
    p=pose(0,arc,strand.x,offset);
    if(t>0.){
      vec3 stream=pose(1,a,mix(2.5,strand.x,fan),offset);
      p=mix(p,stream,t);
      // The tips turn outwards before the span reaches its full width.
      p.x-=stream.x*t*(1.-t)*.44;
    }
  }else{
    vec3 offset=crossSection(a,strand);
    p=pose(index,a,strand.x,offset);
    if(fract(chapter)>0.){
      float t=fract(chapter);
      if(index==1)t=dock.x;
      if(index==2)t=1.-dock.x;
      if(index==3)t=dock.y;
      if(index==4)t=1.-dock.y;
      p=mix(p,pose(index+1,a,strand.x,offset),t);
    }
  }
  vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
  // Anchor projected positions to the DOM. Retain depth shading and a small
  // amount of parallax but keep the camera roll out of the text gutters.
  float locked=dock.x+dock.y;
  clip.xy=mix(clip.xy,2.*p.xy*clip.w/viewport,locked*(.975-.15*dock.y));
  // Local pressure, not a global attraction: nearby strands gently part.
  vec2 delta=clip.xy/clip.w*.5-pointer;
  float radius=min(viewport.x,viewport.y)*.19;
  vec2 d=delta*viewport/radius;
  clip.xy+=delta*clip.w*.18*influence*exp(-dot(d,d)*2.);
  return clip;
}
`;
