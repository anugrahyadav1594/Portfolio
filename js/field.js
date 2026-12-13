// A single parameter space: u runs along a strand, v across its face, lane
// identifies a bundle. Dust samples the very same surface as the ribbons.
export const vertex = `
uniform vec2 viewport, heroFrame;
uniform float chapter, clock, pixelRatio, highlight;
varying vec3 uvw, col;
varying float shine;
varying float intensity;
const float TAU=6.2831853;
float small, t, mobile;
vec3 pose(int section,float u,float v,float lane){
 float a=u*TAU;
 float k=lane-2.5;
 float wave=sin(2.*a+t+lane*.41);
 float f=v+.19*k;
 vec3 p;
 if(section==0){
  // A continuous loop. The changing roll folds the broad face into an edge.
  float b=a+0.05*sin(t+a*2.);
  float roll=2.*b+.2+.47*sin(t+b)+k*.12;
  float width=.103*f+.017*wave;
  vec2 normal=normalize(vec2(-.47*cos(2.*b+.14)-.167*cos(b),.348*cos(b)));
  float x=.348*sin(b)+width*normal.x*cos(roll);
  float y=.235*sin(2.*b+.14)+.167*sin(b)+width*normal.y*cos(roll);
  float z=.09*cos(b)+width*sin(roll);
  p=vec3(x,y,z)*mix(min(viewport.x*.495,viewport.y*.81),heroFrame.y,mobile);
  p.xy+=viewport*mix(vec2(.222,-.012),vec2(0.,heroFrame.x),mobile);
 }else if(section==1){
  p=vec3(u*1.36-.68,-.19+.1*k+.14*sin(a*1.3+t*.4+k*.3)+.026*v,.11*cos(a))*viewport.x;
  p.y*=min(1.,viewport.y/viewport.x);
 }else if(section==2){
  p=vec3(mix(-.16,-.43,mobile)+(.047*wave+.015*k+.006*v)*small,.64-u*1.28,.11*cos(a+k))*vec3(viewport,viewport.y);
 }else if(section==3){
  float r=.29+.014*v;
  p=vec3(r*cos(a)+.22,.12*k+.115*sin(a)+.065*cos(a),r*sin(a))*vec3(viewport,viewport.y);
 }else if(section==4){
  // Six orbital planes share the same two poles.
  float angle=lane*TAU/12.+t*.09;
  float r=(.30+.012*v)*sin(a);
  p=vec3(r*cos(angle),.36*cos(a),r*sin(angle))*small*viewport.y;
 }else if(section==5){
  p=vec3(.68*cos(a),(.22+.025*k)*sin(a)+.025*v-.06,.14*sin(a))*vec3(viewport,viewport.y);
 }else{
  float radius=.423+.012*k+.022*v+.018*wave;
  p=vec3(radius*cos(a),radius*sin(a),.12*cos(2.*a+k))*small*viewport.y;
 }
 return p;
}
void main(){
 small=min(1.,viewport.x/viewport.y);mobile=viewport.x<=700.?1.:0.;t=clock*.26;
 float u=position.x,v=position.y,lane=mod(position.z,6.);
 #ifdef DUST
 if(position.z<6.)u=fract(u+clock*(.015+.003*lane));
 #endif
 int index=min(5,int(chapter));float mixAmount=chapter-float(index);
 vec3 pos=pose(index,u,v,lane);
 if(mixAmount>0.)pos=mix(pos,pose(index+1,u,v,lane),mixAmount);
 float hero=1.-smoothstep(.0,1.,chapter);
 float selected=(1.-smoothstep(.0,1.,abs(chapter-4.)))*(1.-step(.4,abs(lane-highlight)));
 intensity=mix(.47+1.1*selected,1.,hero);
 // Leave a quiet interval when the geometry crosses the text columns.
 intensity*=1.-.67*pow(abs(sin(chapter*3.14159)),2.);
 intensity*=mix(1.,.48,mobile*(1.-hero));
 #ifdef EDGES
 // Connections follow the same anchors as the bright points, and dissolve
 // between the organizational layers and the technology globe.
 intensity*=1.-smoothstep(.05,.6,min(abs(chapter-3.),abs(chapter-4.)));
 #endif
 #ifdef DUST
 bool node=position.z>=6.;
 float scatter=position.x*951.+position.y*17.;
 pos+=vec3(cos(scatter),sin(scatter*4.),sin(scatter))*small*viewport.y*.15*pow(abs(v),3.);
 #endif
 // Interpolate lighting across the strip rather than recalculating per pixel.
 float k=.5+.47*sin(u*6.2831853-.7+.2*sin(clock*.31)+.12*lane)+.12*v;
 col=mix(vec3(.015,.84,1.),vec3(.04,.21,1.),smoothstep(.02,.45,k));
 col=mix(col,vec3(.51,.14,1.),smoothstep(.42,.78,k));
 col=mix(col,vec3(1.,.24,.79),smoothstep(.76,1.15,k));
 shine=.58+.42*sin(18.85*u-clock*.7+lane);
 uvw=vec3(u,v,lane);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 gl_PointSize=pixelRatio*(1.5+3.*fract(position.x*253.));
 #ifdef DUST
 if(node){
  gl_PointSize=pixelRatio*(12.+5.*sin(4.*u+t+lane)+selected*12.);
  uvw.z+=6.;
 }
 #endif
}`;
export const fragment = `
uniform float clock;
varying vec3 uvw, col;
varying float shine;
varying float intensity;
void main(){
 float u=uvw.x,v=uvw.y,lane=uvw.z;
 #ifdef EDGES
 gl_FragColor=vec4(.52,.71,1.,intensity*.38);
 #else
 #ifdef DUST
 float d=length(gl_PointCoord-.5)*2.;
 if(lane>=6.)gl_FragColor=vec4(col+.36, (exp(-55.*d*d)+.43*exp(-5.*d))*min(1.6,intensity*2.));
 else gl_FragColor=vec4(col+.4,pow(max(0.,1.-d),2.)*min(1.,.05+intensity));
 #else
 float band=abs(v);
 float line=abs(v-.42*sin(lane*3.));

 #ifdef SIMPLE
 float grain=.12;
 #else
 float grain=pow(.5+.5*cos(v*104.+lane),9.)*(1.-smoothstep(.01,.04,fwidth(v)));
 #endif
 float bright=.057+.255*grain+.36*exp(-14.*line)+1.15*exp(-125.*line)+.6*exp(-130.*abs(band-.88));
 gl_FragColor=vec4(col+.21*shine,bright*(.56+.64*shine)*intensity*(1.-smoothstep(.89,1.,band)));
 #endif
 #endif
}`;
