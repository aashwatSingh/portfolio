/**
 * The hero background: black liquid metal under one violet lamp. It flows by itself, and the pointer or a tap
 * leaves ripples. Raw WebGL, no dependencies.
 *
 * `startLiquid(canvas)` returns null without WebGL, so the CSS bloom behind the canvas stays. With reduced motion,
 * Save-Data or software rendering it draws one still picture. Otherwise it moves, and pauses offscreen and in
 * hidden tabs. `localStorage["liquid:gl"] = "force"` skips the software check for tests.
 */
export type Liquid = {
  moving: boolean;
  /** Stops the motion and keeps the picture. */
  hold: () => void;
  stop: () => void;
};

const DROPS = 8;

const VERTEX = `
attribute vec2 p;
varying vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
varying vec2 uv;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;
uniform vec4 uDrops[${DROPS}]; // where it fell, how far it has spread, how strong it still is

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// The slope of the liquid. Each step bends the next, which is what makes it fold like metal and not like water.
// dx and dy carry the derivative along, so the surface is only worked out once.
vec2 flow(vec2 p) {
  float t = uTime * 0.17;
  float scale = mix(2.0, 1.35, clamp(uRes.x / uRes.y, 0.4, 1.4) - 0.4); // finer folds on a narrow screen
  vec2 dx = vec2(scale, 0.0), dy = vec2(0.0, scale);
  p *= scale;
  for (int i = 1; i < 5; i++) {
    float k = float(i);
    vec2 f = vec2(1.6, 1.4) * k;
    vec2 a = f * p.yx + vec2(t * 1.2 + k * 1.1, k * 2.3 - t);
    vec2 bend = -0.62 / k * f * sin(a);
    p += 0.62 / k * cos(a);
    dx += bend * dx.yx;
    dy += bend * dy.yx;
  }
  const vec2 w = vec2(1.2, 1.5);
  return cos(dot(p, w)) * vec2(dot(dx, w), dot(dy, w));
}

// The slope of the rings spreading from each drop.
vec2 rings(vec2 p) {
  vec2 slope = vec2(0.0);
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 drop = uDrops[i];
    if (drop.w < 0.01) continue;
    vec2 d = p - drop.xy;
    float r = length(d);
    float x = r - drop.z;
    slope += d / max(r, 0.001) * sin(x * 46.0) * exp(-x * x * 90.0) * drop.w * smoothstep(0.0, 0.05, r);
  }
  return slope;
}

void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec3 n = normalize(vec3(-flow(p) * 0.2 - rings(p) * 0.75, 1.0));
  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0); // what this point reflects

  vec3 abyss = vec3(0.141, 0.0, 0.275);
  vec3 volt = vec3(0.545, 0.0, 1.0);
  vec3 signal = vec3(1.0, 0.0, 0.5);
  vec3 bone = vec3(0.93, 0.89, 1.0);

  float key = max(dot(r, normalize(vec3(0.5, 0.62, 0.6))), 0.0);
  float rim = max(dot(r, normalize(vec3(-0.75, -0.2, 0.45))), 0.0);
  float low = max(dot(r, normalize(vec3(0.7, -0.6, 0.35))), 0.0);

  float key3 = key * key * key, rim3 = rim * rim * rim;

  vec3 col = abyss * (0.12 + 0.75 * smoothstep(-0.7, 0.9, r.y));
  col += volt * (0.72 * key3 * key3 + 0.3 * rim3 * rim3);
  col += signal * 0.55 * pow(low, 14.0);
  col += bone * (0.85 * pow(key, 110.0) * smoothstep(0.42, 0.8, uv.y) + 0.24 * pow(rim, 40.0));

  // Lit from the upper right, so the far side stays black.
  vec2 lamp = p - vec2(0.8 * aspect, 0.86);
  col *= 0.1 + 1.15 * exp(-dot(lamp, lamp) * 1.5);
  vec2 m = (uv - uMouse) * vec2(aspect, 1.0);
  col += volt * 0.3 * exp(-dot(m, m) * 10.0) * (0.15 + key3);

  // Dark floor for the type, then dither so the gradients do not band.
  col *= mix(0.08, 1.0, smoothstep(0.05, 0.72, uv.y));
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.018;
  gl_FragColor = vec4(max(col, 0.0) + 0.0196, 1.0);
}
`;

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
/** The shapes are soft, so it is drawn at reduced resolution and scaled up. */
const SCALE = 0.6;
/** Where in the flow it starts, and what the still picture shows. */
const START = 14;

function forced(): boolean {
  try {
    return localStorage.getItem('liquid:gl') === 'force';
  } catch {
    return false;
  }
}

function build(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

export function startLiquid(canvas: HTMLCanvasElement): Liquid | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const program = build(gl);
  if (!program) return null;

  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software = !!info && SOFTWARE.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) && !forced();
  const moving = !software && !connection?.saveData && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uRes = uniform('uRes');
  const uMouse = uniform('uMouse');
  const uTime = uniform('uTime');
  const uDrops = uniform('uDrops');

  const target = { x: 0.7, y: 0.6 };
  const mouse = { ...target };
  const drops = new Float32Array(DROPS * 4);
  let next = 0;
  let from = { x: 0, y: 0 };
  let raf = 0;
  let last = 0;
  let time = START;
  let drip = START + 1.2;
  let visible = true;
  let held = !moving;
  let shone = '';
  const host = canvas.parentElement?.parentElement;

  const drop = (x: number, y: number, force: number) => {
    drops.set([(x * canvas.width) / canvas.height, y, 0, force], next * 4);
    next = (next + 1) % DROPS;
  };
  /** Slides the reflection in any .chrome text over the liquid. */
  const shine = () => {
    const at = `${Math.round((1 - mouse.y) * 50 + mouse.x * 50)}%`;
    if (at === shone) return;
    shone = at;
    host?.style.setProperty('--shine', at);
  };
  const draw = () => {
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uTime, time);
    gl.uniform4fv(uDrops, drops);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    const width = Math.max(1, Math.round(canvas.clientWidth * SCALE));
    const height = Math.max(1, Math.round(canvas.clientHeight * SCALE));
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    draw(); // resizing clears the canvas
  };
  const frame = (now: number) => {
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += delta;
    for (let i = 0; i < drops.length; i += 4) {
      drops[i + 2] += delta * 0.42;
      drops[i + 3] *= Math.exp(-1.7 * delta);
    }
    if (time > drip) {
      drop(0.55 + 0.4 * Math.abs(Math.sin(time * 7)), 0.45 + 0.45 * Math.abs(Math.sin(time * 3)), 0.8);
      drip = time + 5;
    }
    const ease = 1 - Math.pow(0.0015, delta);
    mouse.x += (target.x - mouse.x) * ease;
    mouse.y += (target.y - mouse.y) * ease;
    shine();
    draw();
    raf = requestAnimationFrame(frame);
  };
  const update = () => {
    const run = visible && !held && !document.hidden;
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const onPointer = (e: PointerEvent) => {
    if (!raf) return;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = 1 - (e.clientY - box.top) / box.height;
    target.x = x;
    target.y = y;
    const tap = e.type === 'pointerdown';
    const moved = Math.hypot(((x - from.x) * box.width) / box.height, y - from.y);
    if (y < 0 || y > 1 || (!tap && moved < 0.09)) return;
    from = { x, y };
    drop(x, y, tap ? 1 : 0.45);
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const views = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  views.observe(canvas);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onPointer, { passive: true });
  resize();
  update();

  return {
    moving,
    hold: () => {
      held = true;
      update();
    },
    stop: () => {
      held = true;
      update();
      sizes.disconnect();
      views.disconnect();
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('pointerdown', onPointer);
    },
  };
}
