export function mountField(sections) {
const canvas = document.createElement('canvas');
canvas.id = 'expressive-field';
Object.assign(canvas.style, {
  position: 'fixed',
  inset: '0',
  width: '100%',
  height: '100%',
  pointerEvents: 'none',
  zIndex: '0'
});
document.body.prepend(canvas);

const gl = canvas.getContext('webgl', {
  alpha: true,
  antialias: false,
  depth: false,
  powerPreference: 'low-power'
});

if (!gl) {
  canvas.remove();
  return null;
}

const vertex = `
attribute vec3 sphere, torus, attractor;
attribute vec3 style;
uniform vec3 weights;
uniform vec3 targetSphere, targetTorus, targetAttractor;
uniform float targetId, focus;
uniform float time, aspect, scale, energy, failure;
varying vec3 tint;
varying float opacity;

vec3 positionAt(vec3 s,vec3 q,vec3 l,float id,float t){
  vec3 p=s*weights.x+q*weights.y+l*weights.z;
  p *= 1.+(.035+.075*energy)*sin(id*29.+t*1.4+length(p));
  p += .08*energy*vec3(sin(id*20.+t),sin(id*31.-t),cos(id*39.+t));
  float a=t*.25, b=.36+.13*sin(t*.21);
  p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
  p.yz=mat2(cos(b),-sin(b),sin(b),cos(b))*p.yz;

  return p;
}
void main(){
  float id=style.x, trail=style.y, kind=style.z;
  float t=time-trail*.24;
  vec3 p=positionAt(sphere,torus,attractor,id,t);
  vec3 target=positionAt(targetSphere,targetTorus,targetAttractor,targetId,time);
  p-=target*focus;
  p*=1.+focus*1.8;
  float perspective=5.1/(5.1-p.z);
  vec2 xy=p.xy*perspective*.69*min(1.,aspect*.86);
  gl_Position=vec4(xy.x/aspect+max(0.,min(.12,(aspect-.9)*.15)),xy.y+.01,0.,1.);
  float bright=clamp(.5+p.z*.28,.16,1.);
  vec3 cold=mix(vec3(.19,.43,1.),vec3(.52,1.,.85),sin(id*11.+t*.23)*.5+.5);
  tint=mix(cold,vec3(1.,.48,.30),failure*.62);
  opacity=(.23+bright*.70)*(1.-trail*.70)*(kind>.5?.78:1.);
  gl_PointSize=scale*(kind>.5 ? 2.2 : 3.+5.*pow(fract(id*131.17),6.))*(.8+perspective*.3);
}`;
const fragment = `
precision mediump float;
varying vec3 tint;
varying float opacity;
void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float core=exp(-r*r*12.);
  float halo=exp(-r*r*3.6)*(1.-smoothstep(.7,1.,r));
  gl_FragColor=vec4(mix(tint,vec3(.92,1.,1.),core*.66),opacity*(core*.92+halo*.51));
}`;
function shader(type, code) {
  const object = gl.createShader(type);
  gl.shaderSource(object, code); gl.compileShader(object);
  if (!gl.getShaderParameter(object, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(object));
  return object;
}
const pipeline = gl.createProgram();
gl.attachShader(pipeline, shader(gl.VERTEX_SHADER, vertex));
gl.attachShader(pipeline, shader(gl.FRAGMENT_SHADER, fragment));
gl.linkProgram(pipeline);
if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pipeline));
gl.useProgram(pipeline);
const uniforms = Object.fromEntries(['weights','time','aspect','scale','energy','failure','targetSphere','targetTorus','targetAttractor','targetId','focus'].map(name => [name, gl.getUniformLocation(pipeline,name)]));
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

const points = [];

const count = 2800;
const destinations = new Map();
const sectionIndices = new Map(sections.map((section,i) =>
  [Math.floor(i*count/sections.length),section.id]));

const tau = Math.PI * 2;
const golden = Math.PI * (3 - Math.sqrt(5));
let x=.1,y=0,z=0;
function lorenz() {
  const dx=10*(y-x), dy=x*(28-z)-y, dz=x*y-8*z/3;
  x+=dx*.004; y+=dy*.004; z+=dz*.004;
  return [x*.065,(z-25)*.066,y*.046];
}
for(let i=0;i<500;i++) lorenz();
for(let i=0;i<count;i++){
  const id = i/count;
  const height = 1-2*(i+.5)/count;
  const radius = Math.sqrt(1-height*height);
  const a = i*golden;
  const b = tau*((i*.754877666)%1);
  const sphere = [radius*Math.cos(a),height,radius*Math.sin(a)].map(v=>v*(.90+.17*Math.sin(i*53.17)**2));
  const torus = [(1+.35*Math.cos(b))*Math.cos(a), .35*Math.sin(b), (1+.35*Math.cos(b))*Math.sin(a)];
  const attractor = lorenz();
  if(sectionIndices.has(i)){
    destinations.set(sectionIndices.get(i),{sphere,torus,attractor,id});
  }
  points.push(...sphere,...torus,...attractor,id,0,0);
  if(i%4===0) points.push(...sphere,...torus,...attractor,id,.8,0);
}
for(let ring=0;ring<5;ring++){
  for(let i=0;i<230;i++){
    const a=tau*i/230;
    const axial=(ring-2)*.11;
    const r=1.18+ring*.12;
    const p=[r*Math.cos(a),axial+.36*Math.sin(a+ring*.8),r*Math.sin(a)];
    const q=[r*Math.cos(a),axial+.055*Math.sin(a*6),r*Math.sin(a)];
    points.push(...p,...q,...p,(ring*230+i)/1150,0,1);
  }
}
const geometry=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
['sphere','torus','attractor','style'].forEach((name,index)=>{
  const location=gl.getAttribLocation(pipeline,name);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location,3,gl.FLOAT,false,48,index*12);
});

const weights = [1,0,0];
const velocity = [0,0,0];

let clock = 0;
let lastFrame = 0;
let shape = 0;
let nextShape = 7;
let energy = 0;

let failure = 0;
let focus = 0;
let focusGoal = 0;
let focusVelocity = 0;
let target = destinations.values().next().value;


function resize() {
  const ratio = Math.min(1,1050/canvas.clientWidth,660/canvas.clientHeight);
  canvas.width = Math.max(1,Math.round(canvas.clientWidth*ratio));
  canvas.height = Math.max(1,Math.round(canvas.clientHeight*ratio));
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform1f(uniforms.aspect,canvas.width/canvas.height);
  gl.uniform1f(uniforms.scale,Math.max(.68,canvas.height/620));
}

function animate(timestamp) {
  requestAnimationFrame(animate);
  const elapsed = timestamp-lastFrame;
  if(lastFrame && elapsed<31) return;
  const dt = lastFrame ? Math.min(elapsed/1000,.05) : 0;
  lastFrame = timestamp;
  clock += dt;

  if(clock>=nextShape){
    shape=(shape+1)%3;
    nextShape=clock+7;
  }

  for(let i=0;i<3;i++){
    velocity[i]=(velocity[i]+((i===shape?1:0)-weights[i])*12*dt)*Math.exp(-4.5*dt);
    weights[i]+=velocity[i]*dt;
  }

  energy*=Math.exp(-dt*1.1);
  failure*=Math.exp(-dt*.65);


  focusVelocity=(focusVelocity+(focusGoal-focus)*12*dt)*Math.exp(-4.5*dt);
  focus+=focusVelocity*dt;
  gl.uniform1f(uniforms.focus,focus);
  gl.uniform1f(uniforms.targetId,target.id);
  gl.uniform3fv(uniforms.targetSphere,target.sphere);
  gl.uniform3fv(uniforms.targetTorus,target.torus);
  gl.uniform3fv(uniforms.targetAttractor,target.attractor);

  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform3fv(uniforms.weights,weights);
  gl.uniform1f(uniforms.time,clock);
  gl.uniform1f(uniforms.energy,energy);
  gl.uniform1f(uniforms.failure,failure);
  gl.drawArrays(gl.POINTS,0,points.length/12);
}

window.addEventListener('resize',resize);
resize();
requestAnimationFrame(animate);

return {
  canvas,

  focusSection(id) {
    if(!destinations.has(id)) return;
    target=destinations.get(id);
    focusGoal=id===sections[0].id?0:1;
  },
  impulse(value=1) {
    energy=Math.max(energy,value);
  },
  formation(value) {
    shape=value;
    nextShape=clock+7;
  }
};
}
