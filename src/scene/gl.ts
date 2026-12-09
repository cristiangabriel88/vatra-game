// The light pass. Takes a painted room (colour + relief + fire-shadow mask) and lights it per pixel from
// real sources; then lays flames, embers, sparks and smoke over it. Plain WebGL2, no library.

export interface Light {
  /** Position in pixels; z in screen heights, out of the wall toward the viewer. */
  x: number; y: number; z: number;
  r: number; g: number; b: number;
  /** Reach, in screen heights. */
  radius: number;
  /** 1 when the fire-shadow mask applies to this light. */
  shadowed?: boolean;
  /** Out of doors: how far off the light is, 0 at hand to 1 on the horizon. */
  depth?: number;
}
export interface FireParams {
  /** Mouth of the fireplace: centre x, base y, half width, height (pixels). */
  x: number; y: number; hw: number; h: number;
  /** Flame strength 0..1, ember glow 0..1, smoke 0..1. */
  k: number; hot: number; smoke: number;
  /** Flame colours from the base out to the core. */
  pal: [number, number, number][];
  seed: number;
}
export interface Dot { x: number; y: number; size: number; r: number; g: number; b: number; a: number }
export interface Frame {
  mode: 'lit' | 'flat';
  time: number;
  ambient: [number, number, number];
  lights: Light[];
  /** The y of the floor line, pixels; below it the surface faces up. */
  floorY: number;
  /** Where the outside shows through: x, y, w, h in pixels. */
  window: [number, number, number, number] | null;
  fire: FireParams | null;
  dots: Dot[];
  /** Post: vignette strength, grain strength, a dark band crossing (x 0..1 or -1), hover rect, camera shake px. */
  vignette: number; grain: number; sweep: number;
  hover: [number, number, number, number] | null;
  shake: [number, number];
  /** Debug view: 0 final, 1 colour, 2 relief, 3 light only, 4 shadow mask. */
  view: number;
  /** Heat shimmer above the fire, 0..1. */
  shimmer: number;
  /** The sky, where the room is cut away outside the window (gaps in the logs, a split door). */
  sky: [number, number, number];
  /** Smoke hanging under the ceiling when the chimney does not draw, 0..1. */
  haze: number;
  /** Out of doors: the whole picture is drawn by the outdoor pass from this. */
  out?: OutFrame;
  /** Indoors: the world beyond the window, drawn by the outdoor pass into the window at this size (pixels). */
  winOut?: OutFrame; winSize?: [number, number];
}
type RGB = [number, number, number];
/** Everything the outdoor pass needs that changes from frame to frame: the sky, the sun and moon, the air, the weather. */
export interface OutFrame {
  skyTop: RGB; skyHor: RGB; cloudCol: RGB; fogCol: RGB;
  /** The sun's disc and glow: colour, and on the picture x, y, radius in pixels, strength (0 when it is down). */
  sunCol: RGB; sun: [number, number, number, number];
  moon: [number, number, number, number];
  /** The light the land is lit by, sun or moon: colour times strength, and the way it comes from (y down, z toward the viewer). */
  key: RGB; keyDir: RGB;
  /** Light from the whole sky. */
  ambient: RGB;
  /** The horizon's y in pixels; stars, cloud cover 0..1, wind 0..~2, rain, snow 0..1. */
  horizon: number; stars: number; cloud: number; wind: number; rain: number; snow: number;
  /** Haze everywhere, and how much more of it the far distance gets; mist lying low. */
  fog: number; fogDepth: number; mist: number;
  /** The surface of still water, pixels from the top, or 0 for none. */
  waterY: number;
  flash: number;
  /** How strongly the cue layer (a figure at the treeline) shows, 0..1. */
  fx: number;
  /** How strongly what glows (a lit window, a signal lamp) shows: full at night, faint by day. */
  glow: number;
  /** Lamps, lit windows, a carried light. Each lights only what stands at about its `depth`. */
  lights: Light[];
}

// uFlip is 1 only when drawing into a texture, which is stored bottom row first
const VS = `#version 300 es
in vec2 p; out vec2 uv; uniform vec2 uShake; uniform float uFlip;
void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p.x + uShake.x, p.y*(1. - 2.*uFlip) + uShake.y, 0., 1.); }`;

const NOISE = `
float h1(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float hashI(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;

const FS_MAIN = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uCol, uRel, uShd, uWin, uGlass;
uniform vec2 uRes; uniform float uTime, uFloor, uVig, uGrain, uSweep, uShimmer, uHaze;
uniform int uMode, uView, uN;
uniform vec3 uAmb, uSky; uniform vec4 uWinRect, uHover, uFireBox;
uniform vec4 uLP[12]; uniform vec4 uLC[12];
${NOISE}
void main(){
  vec2 px = uv*uRes; vec2 tuv = uv;
  if (uMode == 1) { o = vec4(texture(uCol, uv).rgb, 1.); return; }
  // heat shimmer just above the mouth of the fire
  if (uShimmer > 0.01) {
    vec2 d = (px - vec2(uFireBox.x, uFireBox.y - uFireBox.w*1.25)) / vec2(uFireBox.z*1.1, uFireBox.w*0.7);
    float m = exp(-dot(d,d)*1.6) * uShimmer;
    tuv += vec2(vnoise(vec2(px.x*.06, px.y*.05 + uTime*2.2)) - .5, 0.) * m * 5. / uRes;
  }
  vec4 col = texture(uCol, tuv);
  vec2 e = 1./uRes;
  float hC = texture(uRel, tuv).r;
  float hx = (texture(uRel, tuv+vec2(e.x,0.)).r - texture(uRel, tuv-vec2(e.x,0.)).r)*.6 + (texture(uRel, tuv+vec2(e.x*2.5,0.)).r - texture(uRel, tuv-vec2(e.x*2.5,0.)).r)*.4;
  float hy = (texture(uRel, tuv+vec2(0.,e.y)).r - texture(uRel, tuv-vec2(0.,e.y)).r)*.6 + (texture(uRel, tuv+vec2(0.,e.y*2.5)).r - texture(uRel, tuv-vec2(0.,e.y*2.5)).r)*.4;
  bool fl = px.y > uFloor;
  vec3 base = fl ? vec3(0., -.82, .57) : vec3(0., 0., 1.);
  vec3 n = normalize(base + vec3(-hx, -hy, 0.) * (3.4 * uRes.y / 420.));
  float asp = uRes.x/uRes.y;
  vec3 P = vec3(uv.x*asp, uv.y, fl ? (px.y-uFloor)/uRes.y*1.15 : hC*.02);
  float shd = texture(uShd, tuv).r;
  vec3 L = uAmb * (.75 + .25*hC);
  for (int i=0;i<12;i++){ if (i>=uN) break;
    vec3 lp = vec3(uLP[i].x/uRes.y, uLP[i].y/uRes.y, uLP[i].z);
    vec3 d = lp - P; float dist = length(d); vec3 l = d/dist;
    float q = dist/uLP[i].w;
    float att = 1./(1. + 2.6*q*q) * smoothstep(3.6, 1.2, q);
    float ndl = max(dot(n,l), 0.);
    float lit = att * (.3 + .7*ndl);
    lit *= 1. - shd * uLC[i].w * .78;
    L += uLC[i].rgb * lit;
  }
  vec3 c = col.rgb * L;
  // smoke that the chimney will not take, lying in a slow layer under the ceiling and lit by the room
  if (uHaze > .001) { float hz = uHaze * (1. - smoothstep(.04, .62, uv.y)) * (.65 + .35*fbm(px*.008 + vec2(uTime*.04, uTime*.01))); c = mix(c, (L*.55 + uAmb) * vec3(.46,.43,.38), clamp(hz*.7, 0., .8)); }
  if (uView == 1) c = col.rgb; else if (uView == 2) c = vec3(hC); else if (uView == 3) c = L*.5; else if (uView == 4) c = vec3(shd);
  // the world outside, where the wall is cut away
  if (col.a < .5 && uView == 0 && !(uWinRect.z > 0. && px.x >= uWinRect.x && px.x <= uWinRect.x + uWinRect.z && px.y >= uWinRect.y && px.y <= uWinRect.y + uWinRect.w)) c = uSky;
  else if (uWinRect.z > 0. && col.a < .5) {
    vec2 wuv = (px - uWinRect.xy)/uWinRect.zw;
    if (wuv.x>=0. && wuv.x<=1. && wuv.y>=0. && wuv.y<=1.) {
      // the outdoor pass stores its light squeezed into 0..1 (see FS_OUT); open it back up
      vec3 w = texture(uWin, wuv).rgb; w *= w; w = w / max(1. - w, vec3(.004));
      float dirt = fbm(wuv*vec2(5.,7.)+3.) ; float edge = min(min(wuv.x,1.-wuv.x),min(wuv.y,1.-wuv.y));
      w *= .62 + .38*smoothstep(.25,.7,dirt); w *= .55 + .45*smoothstep(0.,.22,edge);
      vec4 gq = texture(uGlass, wuv); w = mix(w, gq.rgb, gq.a);
      w += L * vec3(.05,.045,.04) * (1.-smoothstep(.3,.75,dirt)) ;
      c = (uView==0) ? w : c;
    } else c = vec3(0.);
  }
  c = 1. - exp(-c*1.55);
  // grade: a little cold in the dark, a little dry overall
  float lum = dot(c, vec3(.3,.59,.11));
  c = mix(vec3(lum), c, .9); c += vec3(-.004, .0, .008)*(1.-lum);
  if (uHover.z > 0.) { vec2 hp = (px-uHover.xy)/uHover.zw; vec2 q2 = smoothstep(vec2(0.), vec2(.18), hp)*smoothstep(vec2(0.), vec2(.18), 1.-hp); c += c*.22*q2.x*q2.y + vec3(.012,.01,.008)*q2.x*q2.y; }
  if (uSweep > -.5) { float s = 1. - smoothstep(0., .25, abs(uv.x-uSweep)); c *= 1. - .8*s; }
  vec2 v = uv - vec2(.5,.55); v.x *= .92;
  c *= 1. - uVig*smoothstep(.28, .82, length(v));
  c += (hashI(floor(px) + vec2(floor(uTime*8.)*17., floor(uTime*8.)*31.)) - .5) * uGrain * (.6 + lum);
  o = vec4(max(c, 0.), 1.);
}`;

const FS_FIRE = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 uRes; uniform float uTime, uK, uHot, uSmoke, uSeed;
uniform vec4 uBox; uniform vec3 uP0, uP1, uP2; uniform sampler2D uShd;
${NOISE}
void main(){
  vec2 px = uv*uRes;
  float x = (px.x-uBox.x)/uBox.z, y = (uBox.y-px.y)/uBox.w;
  float t = clamp((x+1.)*.5, 0., 1.);
  float top = .66 + 2.*t*(1.-t)*.64;
  if (abs(x) > 1. || y < 0. || y > top) discard;
  float T = uTime + uSeed*10.;
  float base = .1, yy = y - base;
  vec3 c = vec3(0.);
  // the back of the firebox, lit from below
  vec2 g = vec2(x*.9, (y-base)*1.5);
  c += uP0 * (.16*uHot + .42*uK) * exp(-dot(g,g)*(2.6-1.3*uK)) * (.9+.1*vnoise(vec2(T*3.,1.)));
  // the ember bed: slow, breathing coals
  float bed = smoothstep(base+.05, base-.03, y) * smoothstep(.0, .035, y) * (1. - smoothstep(.5, .82, abs(x)));
  float cell = fbm(vec2(x*9.+uSeed, y*30.)) ; float breathe = vnoise(vec2(x*5. + T*.22, T*.31 + y*9.));
  float em = bed * smoothstep(.42, .8, cell*.62 + breathe*.5) * uHot;
  c += mix(uP0, uP1, cell) * em * 1.5 + uP0 * bed * uHot * .22;
  // flames: columns of rising, tearing noise
  if (uK > .002 && yy > -.02) {
    float sway = (fbm(vec2(x*1.4 + uSeed, T*.45)) - .5);
    float xs = x + sway * (.12 + .5*max(yy,0.));
    float col = fbm(vec2(xs*2.6 + uSeed*3., T*.32));
    float hgt = (.1 + .92*uK) * (.5 + .95*col) * (1. - .55*smoothstep(.25, .95, abs(x)/(.42+.5*uK)));
    float n1 = fbm(vec2(xs*5.2, yy*3.4 - T*2.3));
    float n2 = fbm(vec2(xs*13. + n1*2., yy*8. - T*3.9));
    float rise = 1. - yy/max(hgt, .02);
    float body = rise*.9 + (n1 - .5)*1.15 + (n2 - .5)*.6;
    float wid = 1. - smoothstep(.5, 1., abs(x)/(.46+.46*uK));
    float f = clamp(body, 0., 1.) * wid * smoothstep(-.02, .03, yy);
    // thin and red at the torn edges, yellow through the body, near white low in the heart
    float a = smoothstep(.0, .62, f);
    float tcol = clamp(f*1.15 + (n2-.5)*.35 - yy*.25/max(hgt,.05), 0., 1.);
    vec3 fc = mix(uP0*.55, uP0, smoothstep(0., .25, tcol));
    fc = mix(fc, uP1, smoothstep(.2, .6, tcol));
    fc = mix(fc, uP2, smoothstep(.62, 1., tcol) * smoothstep(.1, .6, rise));
    c += fc * a * a * (.62 + .4*uK);
    // smoke drawn up the flue, catching a little of the light
    float sm = fbm(vec2(x*2.2 + T*.07, yy*1.7 - T*.5)) * smoothstep(hgt*.6, hgt*1.5 + .1, yy) * (.25 + uSmoke);
    c += vec3(.075,.068,.06) * sm * (.3 + uK);
  }
  // whatever hangs in front of the fire (a pot on its hook) is marked in the green of the shadow mask
  vec4 sh = texture(uShd, uv); c *= 1. - .92*clamp(sh.g - sh.r, 0., 1.);
  o = vec4(c, 1.);
}`;

// Out of doors. The painter bakes only what stands there (colour, relief, and what each pixel is: foliage that sways,
// water, how far off, facing the sky, glowing, getting wet); the sky, the light, the air and the weather are made here.
const FS_OUT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D uCol, uRel, uShd, uExt, uFx;
uniform vec2 uRes; uniform float uTime, uVig, uGrain, uSweep, uFx0;
uniform int uView, uN, uScreen;
uniform vec3 uAmb, uKey, uKeyDir, uSkyTop, uSkyHor, uSunCol, uFogCol, uCloudCol;
uniform vec4 uSun, uMoon, uHover;
uniform float uHorizon, uStars, uCloud, uWind, uRain, uSnow, uFog, uFogDepth, uMist, uWaterY, uFlash, uGlow;
uniform vec4 uLP[12]; uniform vec4 uLC[12];
${NOISE}
vec3 skyAt(vec2 px){
  float s = uRes.y, t = clamp(px.y / max(uHorizon, 1.), 0., 1.);
  vec3 c = mix(uSkyTop, uSkyHor, pow(t, 1.5));
  // cloud: drifting noise, flattened toward the horizon as a real cloud deck is
  vec2 q = px / s;
  vec2 cq = vec2(q.x * 1.2, q.y * 2.4 / max(.2, 1.12 - t)) + vec2(uTime * .01 * (.25 + uWind), 0.);
  float n = fbm(cq * 1.7) * .62 + fbm(cq * 4.6 + 7.3) * .38;
  float cov = clamp(smoothstep(.62 - uCloud * .5, .9 - uCloud * .38, n) * min(1., uCloud * 2.2) + max(0., uCloud - .82) * 4., 0., 1.);
  float clear = 1. - cov;
  vec2 sp = uSun.xy; float sd = length(px - sp) / s;
  vec3 sc = uSunCol * uSun.w;
  if (uSun.w > .001) {
    c += sc * (exp(-sd * 2.2) * .16 + exp(-sd * 7.) * .42 + exp(-sd * 30.) * 1.3) * (1. - cov * .6);
    c += sc * (1. - smoothstep(uSun.z * .55, max(uSun.z, 1.), length(px - sp))) * 4. * clear;
  }
  if (uMoon.w > .001) {
    vec2 md = (px - uMoon.xy) / max(uMoon.z, 1.); float ml = length(md);
    float maria = fbm(md * 1.8 + 3.1);
    c += vec3(.8, .82, .86) * uMoon.w * smoothstep(1., .86, ml) * (.86 - .26 * smoothstep(.5, .64, maria)) * (.15 + .85 * clear);
    c += vec3(.45, .5, .62) * uMoon.w * exp(-ml * ml * .05) * .05 * (1. - cov * .4);
  }
  if (uStars > .001) {
    vec2 g = px / (s * .021), id = floor(g), f = fract(g) - .5;
    float h = hashI(id);
    if (h > .88) {
      vec2 off = vec2(hashI(id + 3.1), hashI(id + 7.7)) - .5;
      float b = smoothstep(.17, .0, length(f - off * .6)) * pow((h - .88) * 8.3, 2.) * (1. + 2.5 * step(.99, h));
      float tw = .6 + .4 * sin(uTime * (.8 + 2.6 * hashI(id + 1.3)) + h * 50.);
      c += vec3(.86, .88, .96) * b * tw * uStars * clear * smoothstep(1., .45, t);
    }
  }
  vec3 cc = uCloudCol * (.72 + .4 * fbm(cq * 3.1 + 11.)) + sc * exp(-sd * 3.) * .3;
  c = mix(c, cc, cov * .97);
  c += vec3(.75, .8, 1.) * uFlash * (.5 + .7 * cov);
  return c;
}
float rainL(vec2 px, float sc, float sp, float sl){
  vec2 q = px / uRes.y * sc * vec2(1., .32); q.x += q.y * sl; q.y -= uTime * sp;
  vec2 g = q * vec2(30., 3.), id = floor(g), f = fract(g);
  float on = step(.7, h1(id)), dx = abs(f.x - .2 - .6 * h1(id + 11.)), dy = fract(f.y - h1(id + 5.));
  return on * smoothstep(.13, 0., dx) * smoothstep(0., .04, dy) * smoothstep(.5, .08, dy);
}
float snowL(vec2 px, float sc, float sp, float dr){
  vec2 q = px / uRes.y * sc; q.y -= uTime * sp; q.x -= uTime * dr + sin(q.y * 1.6 + uTime * .6) * .22;
  vec2 id = floor(q), f = fract(q);
  float h = h1(id), r = .05 + .07 * h1(id + 2.);
  return smoothstep(r, r * .3, length(f - vec2(.2 + .6 * h1(id + 3.), .2 + .6 * h1(id + 9.)))) * step(1. - .72 * uSnow, h);
}
void main(){
  vec2 px = uv * uRes; float k = uRes.y / 420.;
  // wind moves only what is marked as foliage: a crown leans with its neighbours, its leaves flutter on their own
  vec2 tuv = uv;
  float sw = texture(uShd, uv).r;
  if (sw > .004 && uWind > .001) {
    float lean = (vnoise(vec2(px.x * .0035 + uTime * .3 * (.4 + uWind), uTime * .17)) - .5) * 2.;
    tuv.x += (lean + sin(uTime * 4.1 + px.x * .09 + px.y * .05) * .3) * sw * uWind * 2.2 * k / uRes.x;
  }
  vec4 col = texture(uCol, tuv);
  vec4 fx = texture(uFx, uv); fx.a *= uFx0;
  float a = max(col.a, fx.a);
  vec3 S = texture(uShd, tuv).rgb, X = texture(uExt, tuv).rgb;
  vec3 sky = a < .999 ? skyAt(px) : vec3(0.);
  vec3 land = vec3(0.), L = uAmb;
  if (a > .001) {
    vec3 alb = (col.rgb * col.a * (1. - fx.a) + fx.rgb * fx.a) / max(a, .001);
    vec2 e = 1. / uRes;
    float hC = texture(uRel, tuv).r;
    float hx = texture(uRel, tuv + vec2(e.x, 0.)).r - texture(uRel, tuv - vec2(e.x, 0.)).r;
    float hy = texture(uRel, tuv + vec2(0., e.y)).r - texture(uRel, tuv - vec2(0., e.y)).r;
    float depth = S.b;
    vec3 base = normalize(mix(vec3(0., 0., 1.), vec3(0., -.88, .48), X.r));
    vec3 n = normalize(base + vec3(-hx, -hy, 0.) * 3. * k * (1. - depth * .7));
    float skyv = .5 + .5 * clamp(.1 - n.y * 1.1, 0., 1.);
    L = uAmb * skyv * (.8 + .2 * hC) + uKey * smoothstep(-.25, 1., dot(n, uKeyDir));
    vec3 P = vec3(uv.x * uRes.x / uRes.y, uv.y, 0.);
    for (int i = 0; i < 12; i++) { if (i >= uN) break;
      vec3 d = vec3(uLP[i].x / uRes.y, uLP[i].y / uRes.y, uLP[i].z) - P; float dist = length(d), q = dist / uLP[i].w;
      float att = 1. / (1. + 2.6 * q * q) * smoothstep(3.6, 1.2, q) * (1. - smoothstep(.08, .3, abs(depth - uLC[i].w)));
      L += uLC[i].rgb * att * (.3 + .7 * max(dot(n, d / dist), 0.));
    }
    L += vec3(1., 1.1, 1.35) * uFlash * skyv * 1.4;
    vec3 c = alb * L;
    float wet = X.b * uRain;
    c *= 1. - .38 * wet; c += uSkyHor * wet * .16 * X.r;
    c += alb * X.g * 2.4 * uGlow;
    // still water gives back the sky and the bank, broken up by the ripples
    if (S.g > .01 && uWaterY > 0.) {
      float below = clamp((px.y - uWaterY) / max(uRes.y - uWaterY, 1.), 0., 1.);
      float rip = (vnoise(vec2(px.x * .045, px.y * .35 - uTime * 1.2)) - .5) * (2. + 7. * uWind + 9. * uRain) * k * (.2 + below * 1.6);
      vec2 rp = vec2(px.x + rip, 2. * uWaterY - px.y);
      vec2 ruv = rp / uRes; vec4 rc = texture(uCol, ruv);
      vec3 rl = rc.rgb * (uAmb * .85 + uKey * .5) + rc.rgb * texture(uExt, ruv).g * 2.4 * uGlow;
      vec3 refl = mix(skyAt(rp), rl, rc.a);
      c = mix(c, refl * .88, S.g * mix(.82, .4, below));
      c += uSkyHor * S.g * smoothstep(.64, .82, vnoise(vec2(px.x * .03 + uTime * .2, px.y * .22 - uTime * .5))) * .07;
    }
    land = mix(c, uFogCol, clamp(uFog * .35 + depth * uFogDepth, 0., .96));
  }
  vec3 c = mix(sky, land, a);
  if (uMist > .001) {
    float y = (px.y - uHorizon) / uRes.y;
    float m = exp(-pow((y - .05) / .12, 2.)) * uMist * (.5 + .5 * fbm(vec2(px.x / uRes.y * 2.4 + uTime * .03 * (.3 + uWind), px.y / uRes.y * 5.)));
    c = mix(c, uFogCol, clamp(m, 0., .88));
  }
  vec3 air = uAmb * 1.3 + uKey * .25 + vec3(.012) + vec3(uFlash);
  if (uRain > .001) c += air * vec3(.74, .79, .85) * (rainL(px, 1., 1.7, .7) * .45 + rainL(px + 31., 1.6, 2.4, .8) * .7 + rainL(px + 77., 2.5, 3.2, .9)) * uRain * .5;
  if (uSnow > .001) c += air * (snowL(px, 22., .05, .02 * uWind) * .5 + snowL(px + 13., 12., .09, .05 * uWind) * .75 + snowL(px + 41., 6.5, .16, .1 * uWind)) * .9;
  if (uView == 1) c = col.rgb; else if (uView == 2) c = vec3(texture(uRel, uv).r); else if (uView == 3) c = L * .5; else if (uView == 4) c = S;
  if (uScreen == 0) { vec3 e = max(c, 0.) / (1. + max(c, 0.)); o = vec4(sqrt(e), 1.); return; }
  c = 1. - exp(-c * 1.55);
  float lum = dot(c, vec3(.3, .59, .11));
  c = mix(vec3(lum), c, .9); c += vec3(-.004, .0, .008) * (1. - lum);
  if (uHover.z > 0.) { vec2 hp = (px - uHover.xy) / uHover.zw; vec2 q2 = smoothstep(vec2(0.), vec2(.18), hp) * smoothstep(vec2(0.), vec2(.18), 1. - hp); c += c * .22 * q2.x * q2.y + vec3(.012, .01, .008) * q2.x * q2.y; }
  if (uSweep > -.5) { float s = 1. - smoothstep(0., .25, abs(uv.x - uSweep)); c *= 1. - .8 * s; }
  vec2 v = uv - vec2(.5, .55); v.x *= .92;
  c *= 1. - uVig * smoothstep(.28, .82, length(v));
  c += (hashI(floor(px) + vec2(floor(uTime * 8.) * 17., floor(uTime * 8.) * 31.)) - .5) * uGrain * (.6 + lum);
  o = vec4(max(c, 0.), 1.);
}`;

const VS_DOT = `#version 300 es
in vec2 p; in float sz; in vec4 col; out vec4 vc; uniform vec2 uRes; uniform vec2 uShake;
void main(){ vc = col; gl_PointSize = sz; gl_Position = vec4(p.x/uRes.x*2.-1. + uShake.x, 1.-p.y/uRes.y*2. + uShake.y, 0., 1.); }`;
const FS_DOT = `#version 300 es
precision highp float; in vec4 vc; out vec4 o;
void main(){ float d = length(gl_PointCoord-.5)*2.; float a = smoothstep(1., 0., d); o = vec4(vc.rgb * vc.a * a * a, 1.); }`;

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
/** Painted layers the card is sent. `o…` are the outdoor scene's; `win` is drawn into, never sent. */
export type Slot = 'col' | 'rel' | 'shd' | 'glass' | 'ocol' | 'orel' | 'oshd' | 'oext' | 'ofx';
const CLEAR: Slot[] = ['glass', 'ofx'];

export class Compositor {
  private gl: WebGL2RenderingContext;
  private main: Prog; private fire: Prog; private dot: Prog; private out: Prog;
  private tri: WebGLVertexArrayObject; private dotVao: WebGLVertexArrayObject; private dotBuf: WebGLBuffer;
  private tex: Record<string, WebGLTexture> = {};
  private fbo: WebGLFramebuffer; private fboSize: [number, number] = [0, 0];
  private dotData = new Float32Array(7 * 256);
  lost = false;

  static create(canvas: HTMLCanvasElement): Compositor | null {
    try {
      const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
      return gl ? new Compositor(gl, canvas) : null;
    } catch (err) { console.warn('scene: WebGL2 unavailable', err); return null; }
  }

  private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement) {
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.main = this.program(VS, FS_MAIN);
    this.fire = this.program(VS, FS_FIRE);
    this.dot = this.program(VS_DOT, FS_DOT);
    this.out = this.program(VS, FS_OUT);
    this.tri = gl.createVertexArray()!;
    gl.bindVertexArray(this.tri);
    const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.dotVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.dotVao);
    this.dotBuf = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.dotData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 28, 8);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
    for (const k of ['col', 'rel', 'shd', 'win', 'glass', 'ocol', 'orel', 'oshd', 'oext', 'ofx']) {
      const t = gl.createTexture()!; this.tex[k] = t;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(CLEAR.includes(k as Slot) ? [0, 0, 0, 0] : [0, 0, 0, 255]));
    }
    this.fbo = gl.createFramebuffer()!;
  }

  private program(vs: string, fs: string): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string): WebGLShader => {
      const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'sz'); gl.bindAttribLocation(p, 2, 'col');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const u: Prog['u'] = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i)!.name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  }

  /** Send a painted canvas to the card. `col` keeps its alpha: transparent means "window here". */
  upload(slot: Slot, src: HTMLCanvasElement): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }

  /** The outdoor pass: to the screen (tonemapped, with the film), or into the window texture (raw light, squeezed). */
  private outdoor(o: OutFrame, f: Frame, w: number, h: number, screen: boolean, shake: [number, number]): void {
    const gl = this.gl, p = this.out;
    gl.useProgram(p.p);
    ['ocol', 'orel', 'oshd', 'oext', 'ofx'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); });
    gl.uniform1i(p.u.uCol, 0); gl.uniform1i(p.u.uRel, 1); gl.uniform1i(p.u.uShd, 2); gl.uniform1i(p.u.uExt, 3); gl.uniform1i(p.u.uFx, 4);
    gl.uniform2f(p.u.uRes, w, h); gl.uniform2f(p.u.uShake, ...(screen ? shake : [0, 0] as [number, number])); gl.uniform1f(p.u.uFlip, screen ? 0 : 1);
    gl.uniform1f(p.u.uTime, f.time); gl.uniform1i(p.u.uScreen, screen ? 1 : 0); gl.uniform1i(p.u.uView, screen ? f.view : 0);
    gl.uniform1f(p.u.uVig, f.vignette); gl.uniform1f(p.u.uGrain, f.grain); gl.uniform1f(p.u.uSweep, f.sweep); gl.uniform1f(p.u.uFx0, o.fx);
    const hv = screen && f.hover ? f.hover : [0, 0, 0, 0] as [number, number, number, number]; gl.uniform4f(p.u.uHover, ...hv);
    gl.uniform3f(p.u.uAmb, ...o.ambient); gl.uniform3f(p.u.uKey, ...o.key);
    const kd = o.keyDir, kl = Math.hypot(kd[0], kd[1], kd[2]) || 1; gl.uniform3f(p.u.uKeyDir, kd[0] / kl, kd[1] / kl, kd[2] / kl);
    gl.uniform3f(p.u.uSkyTop, ...o.skyTop); gl.uniform3f(p.u.uSkyHor, ...o.skyHor); gl.uniform3f(p.u.uSunCol, ...o.sunCol); gl.uniform3f(p.u.uFogCol, ...o.fogCol); gl.uniform3f(p.u.uCloudCol, ...o.cloudCol);
    gl.uniform4f(p.u.uSun, ...o.sun); gl.uniform4f(p.u.uMoon, ...o.moon);
    gl.uniform1f(p.u.uHorizon, o.horizon); gl.uniform1f(p.u.uStars, o.stars); gl.uniform1f(p.u.uCloud, o.cloud); gl.uniform1f(p.u.uWind, o.wind);
    gl.uniform1f(p.u.uRain, o.rain); gl.uniform1f(p.u.uSnow, o.snow); gl.uniform1f(p.u.uFog, o.fog); gl.uniform1f(p.u.uFogDepth, o.fogDepth);
    gl.uniform1f(p.u.uMist, o.mist); gl.uniform1f(p.u.uWaterY, o.waterY); gl.uniform1f(p.u.uFlash, o.flash); gl.uniform1f(p.u.uGlow, o.glow);
    const n = Math.min(12, o.lights.length);
    const lp = new Float32Array(48), lc = new Float32Array(48);
    for (let i = 0; i < n; i++) { const l = o.lights[i]; lp.set([l.x, l.y, l.z, l.radius], i * 4); lc.set([l.r, l.g, l.b, l.depth ?? 0], i * 4); }
    gl.uniform1i(p.u.uN, n); gl.uniform4fv(p.u.uLP, lp); gl.uniform4fv(p.u.uLC, lc);
    gl.bindVertexArray(this.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Light the view through the window into its own texture, at the size it is shown. */
  private windowView(o: OutFrame, f: Frame, ww: number, wh: number): void {
    const gl = this.gl;
    if (this.fboSize[0] !== ww || this.fboSize[1] !== wh) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex.win);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ww, wh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex.win, 0);
      this.fboSize = [ww, wh];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, ww, wh);
    this.outdoor(o, f, ww, wh, false, [0, 0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  draw(f: Frame, w: number, h: number): void {
    const gl = this.gl;
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    const shake: [number, number] = [f.shake[0] / w * 2, f.shake[1] / h * 2];
    if (f.out) {
      gl.viewport(0, 0, w, h);
      this.outdoor(f.out, f, w, h, true, shake);
      this.dots(f, w, h, shake);
      return;
    }
    if (f.winOut && f.winSize && f.mode === 'lit') this.windowView(f.winOut, f, Math.max(1, Math.round(f.winSize[0])), Math.max(1, Math.round(f.winSize[1])));
    gl.viewport(0, 0, w, h);
    const m = this.main;
    gl.useProgram(m.p);
    gl.uniform1f(m.u.uFlip, 0);
    ['col', 'rel', 'shd', 'win', 'glass'].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[k]); });
    gl.uniform1i(m.u.uCol, 0); gl.uniform1i(m.u.uRel, 1); gl.uniform1i(m.u.uShd, 2); gl.uniform1i(m.u.uWin, 3); gl.uniform1i(m.u.uGlass, 4);
    gl.uniform2f(m.u.uRes, w, h); gl.uniform2f(m.u.uShake, shake[0], shake[1]);
    gl.uniform1f(m.u.uTime, f.time); gl.uniform1f(m.u.uFloor, f.floorY);
    gl.uniform1f(m.u.uVig, f.vignette); gl.uniform1f(m.u.uGrain, f.grain); gl.uniform1f(m.u.uSweep, f.sweep); gl.uniform1f(m.u.uShimmer, f.shimmer); gl.uniform1f(m.u.uHaze, f.haze); gl.uniform3f(m.u.uSky, ...f.sky);
    gl.uniform1i(m.u.uMode, f.mode === 'flat' ? 1 : 0); gl.uniform1i(m.u.uView, f.view);
    gl.uniform3f(m.u.uAmb, ...f.ambient);
    const wr = f.window ?? [0, 0, 0, 0]; gl.uniform4f(m.u.uWinRect, ...wr);
    const hv = f.hover ?? [0, 0, 0, 0]; gl.uniform4f(m.u.uHover, ...hv);
    const fb = f.fire; gl.uniform4f(m.u.uFireBox, fb?.x ?? 0, fb?.y ?? 0, fb?.hw ?? 1, fb?.h ?? 1);
    const n = Math.min(12, f.lights.length);
    const lp = new Float32Array(48), lc = new Float32Array(48);
    for (let i = 0; i < n; i++) { const l = f.lights[i]; lp.set([l.x, l.y, l.z, l.radius], i * 4); lc.set([l.r, l.g, l.b, l.shadowed ? 1 : 0], i * 4); }
    gl.uniform1i(m.u.uN, n); gl.uniform4fv(m.u.uLP, lp); gl.uniform4fv(m.u.uLC, lc);
    gl.bindVertexArray(this.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (f.mode === 'flat' || f.view !== 0) { gl.bindVertexArray(null); return; }

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (fb && (fb.k > 0.001 || fb.hot > 0.001)) {
      const p = this.fire;
      gl.useProgram(p.p);
      gl.uniform2f(p.u.uRes, w, h); gl.uniform2f(p.u.uShake, shake[0], shake[1]);
      gl.uniform1f(p.u.uTime, f.time); gl.uniform1f(p.u.uK, fb.k); gl.uniform1f(p.u.uHot, fb.hot); gl.uniform1f(p.u.uSmoke, fb.smoke); gl.uniform1f(p.u.uSeed, fb.seed);
      gl.uniform4f(p.u.uBox, fb.x, fb.y, fb.hw, fb.h);
      gl.uniform1i(p.u.uShd, 2); gl.uniform3f(p.u.uP0, ...fb.pal[0]); gl.uniform3f(p.u.uP1, ...fb.pal[1]); gl.uniform3f(p.u.uP2, ...fb.pal[2]);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(fb.x - fb.hw) - 8, Math.floor(h - fb.y) - 8, Math.ceil(fb.hw * 2) + 16, Math.ceil(fb.h * 1.35) + 16);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
    }
    this.dots(f, w, h, shake);
  }

  /** Small additive points of light over everything: sparks, flames' hearts, signal lamps, eyes. */
  private dots(f: Frame, w: number, h: number, shake: [number, number]): void {
    const gl = this.gl, nd = Math.min(256, f.dots.length);
    if (nd && f.view === 0) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const d = this.dotData;
      for (let i = 0; i < nd; i++) { const q = f.dots[i]; d.set([q.x, q.y, q.size, q.r, q.g, q.b, q.a], i * 7); }
      const p = this.dot;
      gl.useProgram(p.p);
      gl.uniform2f(p.u.uRes, w, h); gl.uniform2f(p.u.uShake, shake[0], shake[1]);
      gl.bindVertexArray(this.dotVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, nd * 7));
      gl.drawArrays(gl.POINTS, 0, nd);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
