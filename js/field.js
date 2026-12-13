import { curves } from "./curves.js";
import { tracerMotion } from "./tracers.js";

export const vertex = `
${curves}
attribute vec4 strand;
#ifndef EDGES
 attribute float level;
 uniform float detail;
#endif
varying vec3 color;
varying float energy, edge, thickness;

vec3 spectrum(float u){
 float tint=.5+.46*sin(u*tau-.46+.10*strand.x+.31*sin(clock*.095))+.045*cos(strand.z);
 vec3 c=mix(vec3(.015,.84,1.),vec3(.04,.23,1.),smoothstep(.03,.46,tint));
 c=mix(c,vec3(.51,.18,1.),smoothstep(.42,.77,tint));
 return mix(c,vec3(1.,.24,.79),smoothstep(.76,1.15,tint));
}
void main(){
 float hero=weight(0.);
 float path=dock.x,orb=dock.y;
 float selected=weight(4.)*highlights[int(strand.x)];
 #ifdef DUST
 ${tracerMotion}
 if(junction && position.x<.2)u=mix(u,marks[int(strand.x)],path);
 #else
 float u=position.x;
 #endif
 vec4 clip=projectThread(u,strand);
 float depth=clamp((1.54*viewport.y-clip.w)/min(viewport.x,viewport.y),-.36,.36);
 float phase=u-.5*hero;
 float wave=.5+.5*cos(tau*3.*phase-clock*.69+strand.z*.38);
 // Carry a softer pulse down the timeline and lift near orbital arcs.
 float current=0.;
 if(path>0.)current=.5+.5*cos(tau*2.*u-clock*.49+.16*strand.x);
 float light=.68+.32*mix(wave,current,path)+depth*(1.+.52*orb);
 color=spectrum(phase);
 energy=(.25+.75*hero+.65*selected-.11*weight(5.))*light;
 // The opening separates bundles rather than piling them up. Preserve
 // the spectrum there; attenuate dense crossings in later chapters only.
 energy*=1.-.68*smoothstep(1.,1.5,chapter)*pow(abs(sin(chapter*3.14159)),2.);
 if(viewport.x<=700.)energy*=mix(.52,1.,hero);
 #ifndef EDGES
 energy*=smoothstep(0.,1.,detail-level);
 energy*=1.+.46*path+.76*orb;
 #endif
 // Taper the two ends as the closed loops unfold into open paths.
 float release=smoothstep(0.,.18,chapter);
 float openPath=smoothstep(0.,.045,chapter)*(1.-smoothstep(2.72,3.,chapter));
 float tip=mix(.055,.025+.098*release,hero);
 if(viewport.x<=700.)tip=mix(tip,.026,path);
 float screenY=.5*viewport.y*(1.-clip.y/clip.w);
 energy*=mix(1.,smoothstep(62.,125.,screenY),path+orb);
 energy*=mix(1.,smoothstep(0.,tip,min(u,1.-u)),openPath);
 gl_Position=clip;
 #ifdef EDGES
 energy*=.6*(weight(3.)+weight(4.));
 #elif defined(DUST)
 energy*=life*(junction?3.:.47+.96*size);
 // The first set of six junctions follows the measured timeline markers.
 if(junction){
   energy*=mix(1.,position.x<.2?2.2:0.,path);
   // One guide node per orbit stands out from the finer connections.
   gl_PointSize*=1.+.53*path+orb*(position.x < .2 ? .55 : .18);
 }
 edge=junction?1.:0.;
 #else
 // Extrude in projected pixels to retain hairline cores at every depth.
 vec4 next=projectThread(u+.00012,strand);
 vec2 tangent=(next.xy/next.w-clip.xy/clip.w)*viewport;
 vec2 normal=vec2(-tangent.y,tangent.x)*inversesqrt(max(.000001,dot(tangent,tangent)));
 float power=strand.w;
 float halfSpan=mix(1.9,viewport.x<=700.?4.:(viewport.x<1120.?5.5:8.),power);
 edge=position.y*halfSpan;
 thickness=.34+.41*power+.15*depth;
 thickness*=1.+.13*path*current+.48*orb*depth;
 gl_Position.xy+=normal*edge*2.*clip.w/viewport;
 float taper=smoothstep(.0,.15,.5+.5*cos(tau*phase+strand.z));
 energy*=power*mix(taper,1.,power);
 color+=.34*power*pow(wave,4.);
 #endif
}`;

export const fragment = `
uniform float pixelRatio;
uniform vec2 viewport;
varying vec3 color;
varying float energy, edge, thickness;
void main(){
 #ifdef EDGES
 gl_FragColor=vec4(.47,.73,1.,energy);
 #elif defined(DUST)
 float d=length(gl_PointCoord-.5)*2.;
 float point=exp(-6.*d*d);
 if(edge>0.) point=.29*point+exp(-52.*d*d);
 gl_FragColor=vec4(color+.39,energy*point);
 #else
 // Convolve the core with the pixel footprint, retaining integrated energy
 // when a subpixel strand moves. A wider lobe gives local light scattering.
 float w=max(thickness,.72/pixelRatio);
 float d=edge*edge;
 float core=exp(-d/(w*w))*thickness/w;
 float halo=.19*exp(-d*.19);
 if(viewport.x>=1120.)halo+=.043*exp(-d*.052);
 gl_FragColor=vec4(color,(core+halo)*energy);
 #endif
}`;
