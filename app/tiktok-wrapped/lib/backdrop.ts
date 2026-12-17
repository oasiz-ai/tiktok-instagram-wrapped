
export type FieldKind = "ripples" | "waves" | "swirls" | "ribbons" | "tunnel" | "bloom" | "none";

const KIND_INDEX: Record<FieldKind, number> = { none: 0, ripples: 1, waves: 2, swirls: 3, ribbons: 4, tunnel: 5, bloom: 6 };

export type Scene = { kind: FieldKind; ramp: string[]; ground: string; calm?: boolean };

const VERTEX = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uMix;
uniform float uDir;
uniform float uDrag;
uniform float uBoom;
uniform int uKindA;
uniform int uKindB;
uniform float uZoomA;
uniform float uZoomB;
uniform vec3 uRampA[9];
uniform vec3 uRampB[9];

const float TAU = 6.2831853;

float band(float phase, float sharp) { return pow(0.5 + 0.5 * cos(phase * TAU), sharp); }
float sat(float v) { return clamp(v, 0.0, 1.0); }

float swirl(vec2 p, vec2 c, float r, float t, float turn) {
  vec2 d = p - c;
  float dist = length(d * vec2(1.0, 0.9));
  float angle = atan(d.y, d.x);
  float fall = sat(1.0 - dist / r);
  float rings = band(dist * 7.5 / max(r, 0.2) * 0.42 - t * 0.22 + angle * turn / TAU, 1.3);
  return pow(fall, 0.7) * (0.35 + 0.65 * rings);
}

float field(int kind, vec2 p, float aspect, float t) {
  float mid = aspect * 0.5;
  if (kind == 1) {
    float v = 0.0;
    for (int i = 0; i < 2; i++) {
      float cy = i == 0 ? -0.3 : aspect + 0.3;
      float d = length(vec2(p.x * 0.95, p.y - cy));
      float env = sqrt(sat(1.0 - (d - 0.36) / 0.62)) * sat((d - 0.1) / 0.2);
      v += band(d * 6.4 - t * 0.5, 1.5) * env;
    }
    return sat(v);
  }
  if (kind == 2) {
    float wobble = 0.07 * sin(p.x * 5.2 + t * 0.9) + 0.04 * sin(p.x * 11.0 - t * 0.6) + 0.03 * sin(p.x * 2.3 + t * 0.35);
    float y = p.y + wobble;
    float edge = min(y, aspect - y);
    float env = sqrt(sat(1.0 - (edge - 0.05) / 0.62));
    return band(edge * 5.6 + t * 0.32, 1.4) * env;
  }
  if (kind == 3) {
    float v = 0.0;
    v = max(v, swirl(p, vec2(-0.42 + 0.03 * sin(t * 0.5), 0.1), 0.62, t, 1.0));
    v = max(v, swirl(p, vec2(0.46, 0.5 + 0.04 * cos(t * 0.4)), 0.36, t * 1.2, -1.0));
    v = max(v, swirl(p, vec2(-0.5, aspect - 0.5 + 0.04 * sin(t * 0.45)), 0.34, t * 1.1, -1.0));
    v = max(v, swirl(p, vec2(0.38 + 0.03 * cos(t * 0.55), aspect - 0.02), 0.66, t, 1.0));
    v = max(v, swirl(p, vec2(0.12 + 0.3 * sin(t * 0.17), -0.12), 0.3, t * 1.3, 2.0));
    return sat(v);
  }
  if (kind == 4) {
    float u = p.x * 0.8 + p.y * 0.6;
    float sway = 0.08 * sin(p.y * 2.6 + t * 0.5) + 0.05 * sin(p.x * 4.0 - t * 0.37);
    float stripes = band((u + sway) * 4.4 - t * 0.16, 1.4);
    float sash = band((u + sway * 0.6) * 0.92 - 0.02, 1.2);
    float away = length(vec2(p.x * 1.25, (p.y - mid) * 0.82));
    return sash * (0.3 + 0.7 * stripes) * sat((away - 0.34) / 0.42);
  }
  if (kind == 5) {
    float d = length(vec2(p.x, (p.y - aspect * 0.46) * 0.95));
    float rings = band(d * 3.6 - t * 0.5, 1.6);
    return rings * sat((d - 0.36) / 0.3) * sat(1.25 - d * 0.42);
  }
  if (kind == 6) {
    vec2 d = vec2(p.x, (p.y - aspect * 0.44) * 0.92);
    float dist = length(d);
    float angle = atan(d.y, d.x);
    float petals = 0.5 + 0.5 * cos(angle * 7.0 + t * 0.35 + dist * 5.0);
    float rings = band(dist * 4.4 - t * 0.3 + petals * 0.25, 1.4);
    return rings * sat((dist - 0.3) / 0.28) * sat(1.3 - dist * 0.5) * (0.55 + 0.45 * petals);
  }
  return 0.0;
}

vec3 rampColour(vec3 ramp[9], float v) {
  float x = sat(v) * 8.0;
  vec3 colour = ramp[0];
  for (int i = 0; i < 8; i++) {
    colour = mix(colour, ramp[i + 1], sat(x - float(i)));
  }
  return colour;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float aspect = uSize.y / uSize.x;
  vec2 p = vec2(uv.x - 0.5, (1.0 - uv.y) * aspect);

  float m = uMix;
  float ease = m * m * (3.0 - 2.0 * m);
  float travel = aspect * 0.55;
  vec2 pa = p + vec2(0.0, uDir * ease * travel - uDrag * aspect * 0.35);
  vec2 pb = p - vec2(0.0, uDir * (1.0 - ease) * travel);
  vec2 centre = vec2(0.0, aspect * 0.5);
  pa = centre + (pa - centre) * uZoomA;
  pb = centre + (pb - centre) * uZoomB;
  float calm = mix(uZoomA, uZoomB, ease) > 1.01 ? 1.0 : 0.0;
  vec2 hole = mix(vec2(0.6, aspect * 0.3), vec2(0.8, aspect * 0.4), calm);
  float e = length(vec2(p.x / hole.x, (p.y - aspect * 0.5) / hole.y));
  float keep = smoothstep(0.78, 1.22, e);
  float share = ease;
  float front = 0.0;
  if (uBoom > 0.5) {
    pa = centre + (p - centre) * uZoomA;
    pb = centre + (p - centre) * uZoomB;
    float d = length(vec2(p.x, (p.y - aspect * 0.46) * 0.95));
    float radius = (1.0 - pow(1.0 - m, 2.4)) * (aspect * 0.66 + 0.3);
    share = 1.0 - smoothstep(radius - 0.12, radius, d);
    front = exp(-pow((d - radius) / 0.075, 2.0)) * (1.0 - m) * 1.1;
  }
  float va = field(uKindA, pa, aspect, uTime) * (1.0 - share) * keep;
  float vb = field(uKindB, pb, aspect, uTime) * share * keep;
  float surge = sin(m * 3.14159) * 0.22;
  float v = sat((va + vb) * (1.0 + surge) + front * smoothstep(0.5, 1.0, e));

  vec3 colour = mix(rampColour(uRampA, v), rampColour(uRampB, v), share);

  float tick = floor(uTime * 12.0);
  float n = hash(gl_FragCoord.xy + vec2(tick * 37.0, tick * 17.0)) - 0.5;
  float lum = dot(colour, vec3(0.299, 0.587, 0.114));
  colour += n * (0.035 + 0.09 * lum);

  gl_FragColor = vec4(colour, 1.0);
}
`;

function hexToRgb(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

function rampArray(scene: Scene): Float32Array {
  const stops = [scene.ground, ...scene.ramp].slice(0, 9).map(hexToRgb);
  while (stops.length < 9) stops.push(stops[stops.length - 1]);
  return new Float32Array(stops.flat());
}

export type Backdrop = {
  show: (scene: Scene, direction: 1 | -1, instant?: boolean) => void;
  boom: (scene: Scene) => void;
  paint: (target: CanvasRenderingContext2D) => void;
  drag: (offset: number) => void;
  stop: () => void;
};

const TURN_MS = 760;
const BOOM_MS = 620;

export function startBackdrop(canvas: HTMLCanvasElement, first: Scene): Backdrop | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uSize = uniform("uSize");
  const uTime = uniform("uTime");
  const uMix = uniform("uMix");
  const uDir = uniform("uDir");
  const uDrag = uniform("uDrag");
  const uBoom = uniform("uBoom");
  const uKindA = uniform("uKindA");
  const uKindB = uniform("uKindB");
  const uZoomA = uniform("uZoomA");
  const uZoomB = uniform("uZoomB");
  const uRampA = uniform("uRampA[0]");
  const uRampB = uniform("uRampB[0]");

  let from = first;
  let to = first;
  let direction: 1 | -1 = 1;
  let turnStart = -Infinity;
  let booming = false;
  let dragOffset = 0;
  let dragShown = 0;
  let stopped = false;
  let frame = 0;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const started = performance.now();

  const resize = () => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const box = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(box.width * ratio));
    const height = Math.max(1, Math.round(box.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  };
  // Only read layout when the frame changes, including CSS scale changes.
  let needsResize = true;
  const invalidateSize = () => {
    needsResize = true;
    if (reduce && !document.hidden && !stopped) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }
  };

  const setScenes = () => {
    gl.uniform1i(uKindA, KIND_INDEX[from.kind]);
    gl.uniform1i(uKindB, KIND_INDEX[to.kind]);
    gl.uniform1f(uZoomA, from.calm ? 1.18 : 1);
    gl.uniform1f(uZoomB, to.calm ? 1.18 : 1);
    gl.uniform3fv(uRampA, rampArray(from));
    gl.uniform3fv(uRampB, rampArray(to));
  };
  setScenes();

  const render = (now: number) => {
    if (needsResize) {
      resize();
      needsResize = false;
    }
    const mix = Math.min(1, Math.max(0, (now - turnStart) / (booming ? BOOM_MS : TURN_MS)));
    dragShown += (dragOffset - dragShown) * 0.35;
    gl.uniform2f(uSize, canvas.width, canvas.height);
    gl.uniform1f(uTime, reduce ? 4 : (now - started) / 1000);
    gl.uniform1f(uMix, reduce ? 1 : mix);
    gl.uniform1f(uDir, direction);
    gl.uniform1f(uDrag, dragShown);
    gl.uniform1f(uBoom, booming ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return mix;
  };
  const draw = (now: number) => {
    if (stopped) return;
    const mix = render(now);
    if (!reduce || mix < 1) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);

  const observer = new ResizeObserver(invalidateSize);
  observer.observe(canvas);
  window.addEventListener("resize", invalidateSize);
  window.visualViewport?.addEventListener("resize", invalidateSize);

  const onVisible = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden && !stopped) frame = requestAnimationFrame(draw);
  };
  document.addEventListener("visibilitychange", onVisible);

  return {
    show(scene, dir, instant) {
      if (scene.kind === to.kind && scene.ramp === to.ramp && !!scene.calm === !!to.calm) return;
      from = to;
      to = scene;
      direction = dir;
      booming = false;
      turnStart = instant ? -Infinity : performance.now();
      dragOffset = 0;
      setScenes();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    },
    boom(scene) {
      if (scene.kind === to.kind && scene.ramp === to.ramp && !!scene.calm === !!to.calm) return;
      from = to;
      to = scene;
      booming = true;
      turnStart = performance.now();
      setScenes();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    },
    paint(target) {
      render(performance.now());
      target.drawImage(canvas, 0, 0, target.canvas.width, target.canvas.height);
    },
    drag(offset) {
      dragOffset = offset;
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", invalidateSize);
      window.visualViewport?.removeEventListener("resize", invalidateSize);
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
}
