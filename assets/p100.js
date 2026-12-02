// P100: live clock, teletext remote (page numbers and Fastext keys), VHS tear on
// page change, and the dusk/dawn WebGL scene. The page works fully without it.

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
// The system asks for less motion: everything holds still, unless the visitor turns motion on
// here (remembered on this device only).
let motionOn = false;
try { motionOn = localStorage.getItem("p100-motion") === "on"; } catch { /* storage off */ }
const still = { get matches() { return reduce.matches && !motionOn; } };
const motionBtn = document.querySelector(".motion");
function syncMotion() {
  document.documentElement.classList.toggle("motion-on", motionOn);
  if (!motionBtn) return;
  motionBtn.hidden = !reduce.matches;
  motionBtn.setAttribute("aria-pressed", String(motionOn));
  motionBtn.textContent = motionOn ? "Animations on · turn off" : "Animations are off on this device · turn on";
}
if (motionBtn) motionBtn.addEventListener("click", () => {
  motionOn = !motionOn;
  document.documentElement.classList.add("booted");
  try { localStorage.setItem("p100-motion", motionOn ? "on" : "off"); } catch { /* storage off */ }
  syncMotion();
  if (typeof wake === "function") wake();
});
syncMotion();
const light = matchMedia("(prefers-color-scheme: light)");

/* Clock: "WED 02 DEC 23:59:07" in the header, like a teletext header row. */
const clock = document.querySelector(".clock");
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const two = (n) => String(n).padStart(2, "0");
function tick() {
  const d = new Date();
  clock.textContent = `${DAYS[d.getDay()]} ${two(d.getDate())} ${MONTHS[d.getMonth()]} ${two(d.getHours())}:${two(d.getMinutes())}/${two(d.getSeconds())}`;
  setTimeout(tick, 1000 - d.getMilliseconds());
}
if (clock) { clock.hidden = false; tick(); }

/* Page change with a brief VHS tear. */
let tearAt = -1e9;
function go(href) {
  if (still.matches) { location.assign(href); return; }
  tearAt = performance.now();
  root.classList.add("tear");
  wake();
  setTimeout(() => location.assign(href), 280);
  setTimeout(() => root.classList.remove("tear"), 700);
}
addEventListener("pageshow", () => { root.classList.remove("tear"); tearAt = -1e9; });
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (still.matches || a.target || a.getAttribute("href").startsWith("#")) return;
  e.preventDefault();
  go(a.href);
});

/* Remote: type 101/102/103/199, or press R/G/Y/B (or the TV's colour keys). */
const pages = new Map([...document.querySelectorAll("a[data-page]")].map((a) => [a.dataset.page, a]));
const keys = new Map([...document.querySelectorAll("a[data-key]")].map((a) => [a.dataset.key, a]));
const TV_KEYS = { ColorF0Red: "r", ColorF1Green: "g", ColorF2Yellow: "y", ColorF3Blue: "b", 403: "r", 404: "g", 405: "y", 406: "b" };
const search = document.querySelector(".search");
const status = document.querySelector("[role=status]");
const here = search ? search.textContent : "P100";
let typed = "";
let reset = 0;
const note = document.querySelector(".keys-note");
if (note) note.hidden = false;

function show(text, typing) {
  search.textContent = text;
  search.classList.toggle("typing", typing);
  clearTimeout(reset);
  reset = setTimeout(() => { typed = ""; search.textContent = here; search.classList.remove("typing"); }, 2500);
}
function jump(page) {
  const a = pages.get(page);
  if (!a || "P" + page === here) {
    show(`P${page}`, false);
    status.textContent = a ? `Page ${page} is this page.` : `Page ${page} is not on this service.`;
    return;
  }
  status.textContent = `Page ${page}: ${a.textContent.replace(/\s+/g, " ").trim()}.`;
  go(a.href);
}
addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !search) return;
  const t = e.target;
  if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
  const colour = TV_KEYS[e.key] || TV_KEYS[e.keyCode] || (!e.shiftKey && /^[rgyb]$/i.test(e.key) && e.key.toLowerCase());
  if (colour && keys.has(colour)) {
    e.preventDefault();
    const a = keys.get(colour);
    const page = [...pages].find(([, p]) => p.href === a.href);
    show(page ? `P${page[0]}` : here, true);
    go(a.href);
    return;
  }
  if (/^[0-9]$/.test(e.key)) {
    typed = typed.length === 3 ? e.key : typed + e.key;
    show(`P${typed.padEnd(3, "-")}`, true);
    if (typed.length === 3) jump(typed);
  }
});

/* Scene: striped sun, scrolling neon floor, faint scanlines, VHS tear. */
const canvas = document.querySelector(".gl-scene");
const sunEl = document.querySelector(".scene .sun");
const floorEl = document.querySelector(".scene .floor");
const FRAG = `precision mediump float;
uniform vec2 R; uniform float T, H, L, W, D; uniform vec3 S;
float h(float n){return fract(sin(n)*43758.5453);}
float grid(float a,float d){float e=abs(fract(a+.5)-.5)/d;return 1.-smoothstep(.6*D,1.8*D,e)+.22*exp(-e/(5.*D));}
void main(){
 vec2 p=gl_FragCoord.xy;
 float band=floor(p.y/(14.*D));
 p.x+=W*(step(.6,h(band+floor(T*24.)))*(h(band*7.3)-.5)*90.*D+sin(p.y*.07+T*50.)*5.*D);
 vec3 pink=vec3(1.,.443,.808),yel=vec3(1.,.984,.588),vio=vec3(.725,.404,1.);
 vec3 top=mix(vec3(.102,.043,.18),vec3(.957,.925,1.),L);
 vec3 low=mix(vec3(.33,.08,.42),vec3(1.,.83,.91),L);
 vec3 c;
 if(p.y>=H){
  c=mix(low,top,pow(clamp((p.y-H)/max(R.y-H,1.),0.,1.),.5));
  vec2 q=(p-S.xy)/S.z; float d=length(q);
  c+=pink*(.28-.12*L)*(.85+.15*sin(T*.7))*exp(-2.5*max(d-1.,0.));
  vec3 sc=q.y>0.?mix(pink,yel,q.y):mix(pink,vio,-q.y);
  float v=.18-q.y, s=fract(v*4.5-T*.08), gap=clamp(v*.42-.03,0.,.55);
  float a=(1.-smoothstep(1.-1.5/S.z,1.,d))*(gap>0.?smoothstep(gap,gap+1.5/S.z*4.5,s):1.);
  c=mix(c,sc,a);
  // Stars that twinkle, fading towards the horizon (dusk only).
  vec2 sp=p/(26.*D), sid=floor(sp); float sr=h(sid.x*17.1+sid.y*311.7);
  float st=step(.93,sr)*smoothstep(.35,.05,length(fract(sp)-.5-.3*(vec2(h(sr*9.),h(sr*13.))-.5)))*(.55+.45*sin(T*(1.+3.*sr)+sr*40.));
  c+=vec3(.9,.85,1.)*st*(1.-L)*smoothstep(H+40.*D,R.y,p.y)*(1.-a);
  // A shooting star every eleven seconds.
  float sk=floor(T/11.), sf=fract(T/11.)*11.;
  if(sf<1.2){
   vec2 s0=vec2(h(sk*3.1)*R.x, R.y*(.75+.2*h(sk*5.7))), sv=normalize(vec2(-1.,-.38));
   vec2 sq=p-(s0+sv*sf*700.*D); float sl=dot(sq,sv), sw=length(sq-sv*sl);
   c+=vec3(1.,.9,1.)*smoothstep(2.*D,0.,sw)*smoothstep(-260.*D,0.,sl)*step(sl,0.)*(1.-L*.6);
  }
  // Wireframe mountains on the horizon, low in front of the sun, taller at the sides.
  float mx=(p.x-S.x)/R.x, side=smoothstep(.12,.45,abs(mx));
  float mh=p.y<H+R.y*.15?H+R.y*side*(.06+.09*abs(sin(mx*9.+1.3))*abs(sin(mx*23.+.4))):H;
  if(p.y<mh){
   vec3 mc=mix(vec3(.07,.02,.13),vec3(.93,.86,1.),L);
   float edge=smoothstep(2.5*D,0.,mh-p.y);
   float rib=1.-smoothstep(.0,1.2*D,abs(fract(p.x/(38.*D))-.5)*38.*D);
   float tier=1.-smoothstep(.0,1.2*D,abs(fract((mh-p.y)/(22.*D))-.5)*22.*D);
   c=mix(mc,mix(vio,pink,.4),max(edge,.35*max(rib,tier)*smoothstep(0.,60.*D,mh-H)));
  }
 }else{
  float y=H-p.y, k=H/(150.*D), k2=H*H/(90.*D);
  float du=k/y, dv=k2/(y*y);
  float u=(p.x-S.x)*du, w=k2/y+T*.55;
  vec3 f=mix(mix(vec3(.23,.05,.32),vec3(1.,.86,.94),L),mix(vec3(.1,.04,.18),vec3(.95,.89,1.),L),clamp(y/H,0.,1.));
  vec3 ln=mix(pink,mix(pink,vio,.45),L);
  float ux=length(vec2(du,(p.x-S.x)*k/(y*y)));
  float g=max(grid(u,ux)*(1.-smoothstep(.04,.14,ux)),grid(w,dv)*(1.-smoothstep(.08,.3,dv)));
  c=mix(f,ln,clamp(g,0.,1.)*(.25+.75*smoothstep(0.,90.*D,y)));
  c+=pink*.35*exp(-y/(10.*D))*(1.-.5*L);
 }
 c*=1.-(.07-.04*L)*step(.5,fract(gl_FragCoord.y/(3.*D)));
 c+=.045*(1.-.5*L)*exp(-pow((fract(1.-T/7.)*R.y*1.3-gl_FragCoord.y)/(40.*D),2.));
 c+=W*.18*(h(p.y*.13+T)-.5);
 gl_FragColor=vec4(c,1.);
}`;

let gl, prog, loc, raf = 0, visible = true, onScreen = true;
const weak = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4 || (navigator.connection && navigator.connection.saveData);
// The scene is soft light and wide lines: it is drawn at most at 1x and about two million
// pixels, then scaled by the compositor. A device that cannot keep up steps down once more.
const MAX_PIXELS = weak ? 0.9e6 : 1.6e6;
let scale = 1;
let half = false; // true: draw on every other frame (30 fps on a 60 Hz screen)
let last = 0, frameNo = 0, slowFrames = 0, counted = 0;
const t0 = performance.now();

function setup() {
  gl = canvas && canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  loc = Object.fromEntries("R T H L W D S".split(" ").map((n) => [n, gl.getUniformLocation(prog, n)]));
  return true;
}

function size() {
  if (!gl) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1, Math.sqrt(MAX_PIXELS / Math.max(w * h, 1))) * scale;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const s = sunEl.getBoundingClientRect(), f = floorEl.getBoundingClientRect();
  gl.uniform2f(loc.R, canvas.width, canvas.height);
  gl.uniform3f(loc.S, (s.left + s.width / 2) * dpr, (h - s.top - s.height / 2) * dpr, (s.width / 2) * dpr);
  gl.uniform1f(loc.H, (h - f.top) * dpr);
  gl.uniform1f(loc.D, dpr);
}

function draw(now) {
  const moving = !still.matches;
  gl.uniform1f(loc.T, moving ? (now - t0) / 1000 : 0);
  gl.uniform1f(loc.L, light.matches ? 1 : 0);
  gl.uniform1f(loc.W, moving ? Math.max(0, 1 - (now - tearAt) / 280) : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  root.classList.add("gl");
}

function frame(now) {
  raf = 0;
  if (!visible || !onScreen) return;
  // Every frame the screen shows, so motion stays even on 120 and 144 Hz screens; time, not
  // frame count, drives the scene.
  if (!half || (frameNo++ & 1) === 0) {
    // Weak device guard: if most frames miss, draw fewer pixels, then half the frames.
    if (last && ++counted > 10) {
      if (now - last > (half ? 40 : 24)) slowFrames++;
      if (counted > 50) {
        if (slowFrames > 25) { if (scale > 0.6) { scale = 0.6; size(); } else half = true; }
        counted = slowFrames = 0;
      }
    }
    last = now;
    draw(now);
  }
  if (!still.matches) raf = requestAnimationFrame(frame);
}
function wake() { if (gl && !raf) raf = requestAnimationFrame(frame); }

if (setup()) {
  new ResizeObserver(() => { size(); wake(); }).observe(canvas);
  // The power-on animation scales the page while it plays: measure the sun again after it.
  document.body.addEventListener("animationend", (e) => { if (e.target === document.body) { size(); wake(); } });
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; wake(); });
  reduce.addEventListener("change", () => { syncMotion(); wake(); });
  light.addEventListener("change", wake);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); root.classList.remove("gl"); cancelAnimationFrame(raf); raf = 0; gl = null; });
  size();
  wake();
}
