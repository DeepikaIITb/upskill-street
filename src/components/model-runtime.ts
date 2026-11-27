// three.js side of <Model/>. Loaded on demand (dynamic import), so the welcome page and phones
// that never show a live model don't download it.
import { Color, DirectionalLight, FrontSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

let loader: GLTFLoader | null = null;
const cache = new Map<string, Promise<GLTF>>();

function load(url: string) {
  if (!loader) {
    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    draco.setDecoderConfig({ type: "wasm" });
    loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
  }
  if (!cache.has(url)) cache.set(url, loader.loadAsync(url));
  return cache.get(url)!;
}

const ink = () => new Color(getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#2f3e4c");

// the same three-quarter pose the Blender stills use, so the swap from image to live is seamless
const POSE: Record<string, number> = { sign: -42 };

export function mount(canvas: HTMLCanvasElement, host: HTMLElement, url: string, { spin = 0.35, onReady }: { spin?: number; onReady?: () => void }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  // Blender camera: 50mm lens (≈39.6° fov), 4.6 back, 0.95 up
  const camera = new PerspectiveCamera(39.6, 1, 0.1, 50);
  camera.position.set(0, 0.95, 4.6);
  camera.lookAt(0, 0, 0);

  scene.add(new HemisphereLight(0xfff4e6, 0x8d9db0, 2.1));
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(2.5, 3.5, 4);
  const rim = new DirectionalLight(0xfff0e0, 1.4);
  rim.position.set(-3, 2.5, -3);
  scene.add(key, rim);

  const pivot = new Group();
  scene.add(pivot);
  const name = url.split("/").pop()!.replace(".glb", "");
  const baseYaw = ((POSE[name] ?? -28) * Math.PI) / 180;

  const outline = new MeshBasicMaterial({ color: ink(), side: FrontSide });
  const theme = new MutationObserver(() => {
    outline.color.copy(ink());
    draw();
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // size follows the box
  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  // drag / swipe sideways to turn it; flicks keep spinning and ease off.
  // touch-action: pan-y (CSS) keeps vertical page scrolling working on phones.
  let yaw = 0;
  let vel = 0;
  let dragging = false;
  let lastX = 0;
  const down = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    vel = 0;
    canvas.setPointerCapture(e.pointerId);
    wake();
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const d = ((e.clientX - lastX) / Math.max(120, host.clientWidth)) * Math.PI * 1.6;
    lastX = e.clientX;
    yaw += d;
    vel = d;
    wake();
  };
  const up = () => (dragging = false);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  // only animate while on screen and the tab is visible: saves battery
  let visible = true;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  io.observe(host);
  const onVis = () => wake();
  document.addEventListener("visibilitychange", onVis);

  let raf = 0;
  let last = 0;
  let t = 0;
  let ready = false;
  function draw() {
    if (ready) renderer.render(scene, camera);
  }
  function frame(now: number) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    t += dt;
    if (!dragging) {
      yaw += vel + spin * dt;
      vel *= 0.94;
    }
    pivot.rotation.y = baseYaw + yaw;
    pivot.position.y = Math.sin(t * 1.6) * 0.06;
    pivot.rotation.z = Math.sin(t * 1.1) * 0.03;
    draw();
    wake();
  }
  function wake() {
    if (raf || !ready) return;
    if (!visible || document.hidden) {
      last = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  let disposed = false;
  load(url)
    .then((gltf) => {
      if (disposed) return;
      const root = gltf.scene.clone(true);
      root.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        const mat = m.material as MeshStandardMaterial;
        if (mat.name === "Outline") {
          m.material = outline;
        } else {
          // no environment map here, so metal would read as black: keep everything matte-plastic
          m.material = mat.clone();
          (m.material as MeshStandardMaterial).metalness = 0;
        }
      });
      pivot.add(root);
      ready = true;
      resize();
      draw();
      onReady?.();
      wake();
    })
    .catch(() => {
      /* keep showing the still image */
    });

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    theme.disconnect();
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVis);
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    pivot.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh && m.material !== outline) (m.material as MeshStandardMaterial).dispose();
    });
    outline.dispose();
    renderer.dispose();
  };
}
