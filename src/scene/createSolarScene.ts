import * as THREE from "three";
import { PLANETS, PlanetData } from "../data/planets";
import { calculatePlanetPositions } from "../utils/planetPositions";
import { orbitRadius, sceneRadius, textureUrl } from "./planetScene";

export interface PlanetLabel {
  name: string;
  nameRu: string;
  x: number;
  y: number;
  visible: boolean;
  selected: boolean;
  hovered: boolean;
}

export interface SceneHandlers {
  onSelectPlanet: (planet: PlanetData | null) => void;
  onHoverPlanet: (planet: PlanetData | null) => void;
  onLabels: (labels: PlanetLabel[]) => void;
}

export interface SceneHandle {
  setDate: (date: Date) => void;
  setPlaying: (playing: boolean) => void;
  setCamera: (mode: "top" | "perspective" | "window") => void;
  selectPlanet: (name: string | null) => void;
  dispose: () => void;
}

const BASE = PLANETS.map((planet, i) => ({
  planet,
  radius: sceneRadius(planet) * 1.25,
  orbit: orbitRadius(planet, i) * 1.1,
}));

export function createSolarScene(canvas: HTMLCanvasElement, handlers: SceneHandlers): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 600);
  let camMode: "top" | "perspective" | "window" = "perspective";
  let camDist = 74;
  let camYaw = -0.55;
  let camPitch = 0.78;

  const loader = new THREE.TextureLoader();
  const disposables: { dispose: () => void }[] = [];

  /* ---- Свет: мягкое заполнение + солнце, без затухания по расстоянию ---- */
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const hemi = new THREE.HemisphereLight(0xbfe3f7, 0x2a1f14, 0.85);
  scene.add(hemi);
  const sunLight = new THREE.PointLight(0xfff4d6, 3.4, 0, 0);
  scene.add(sunLight);
  const fill = new THREE.DirectionalLight(0xfdf7ea, 0.7);
  fill.position.set(-14, 18, 12);
  scene.add(fill);

  /* ---- Солнце ---- */
  const sunTex = loader.load(textureUrl("Sun"));
  sunTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(sunTex);
  const sunMat = new THREE.MeshBasicMaterial({ map: sunTex });
  disposables.push(sunMat);
  const sunGeo = new THREE.SphereGeometry(3.6, 64, 48);
  disposables.push(sunGeo);
  const sun = new THREE.Mesh(sunGeo, sunMat);
  scene.add(sun);

  const glowTex = makeGlowTexture();
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd06a,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(glowTex, glowMat);
  const glow = new THREE.Sprite(glowMat);
  glow.scale.set(24, 24, 1);
  glow.renderOrder = 5;
  scene.add(glow);

  /* ---- Планеты ---- */
  interface Body {
    planet: PlanetData;
    mesh: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    orbit: number;
    radius: number;
    spin: number;
  }
  const bodies: Body[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  for (const item of BASE) {
    const tex = loader.load(textureUrl(item.planet.name));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    disposables.push(tex);

    const material = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 1,
    });
    disposables.push(material);

    const geo = new THREE.SphereGeometry(item.radius, 48, 32);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.userData.planetName = item.planet.name;
    scene.add(mesh);
    hitMeshes.push(mesh);

    bodies.push({
      planet: item.planet,
      mesh,
      material,
      orbit: item.orbit,
      radius: item.radius,
      spin: 0.22 / Math.max(0.4, item.radius),
    });
  }

  /* ---- Кольца Сатурна: две полосы, наклон как у планеты ---- */
  const saturn = bodies.find((b) => b.planet.name === "Saturn");
  if (saturn) {
    const bands = [
      { inner: 1.42, outer: 1.9, opacity: 0.8, color: 0xe9d5a4 },
      { inner: 1.98, outer: 2.42, opacity: 0.5, color: 0xd8c08a },
    ];
    for (const b of bands) {
      const geo = new THREE.RingGeometry(saturn.radius * b.inner, saturn.radius * b.outer, 96);
      const mat = new THREE.MeshBasicMaterial({
        color: b.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: b.opacity,
      });
      disposables.push(geo, mat);
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = Math.PI / 2 - 0.24;
      ring.rotation.z = 0.12;
      saturn.mesh.add(ring);
    }
  }

  /* ---- Луна у Земли ---- */
  const earth = bodies.find((b) => b.planet.name === "Earth");
  let moon: THREE.Mesh | null = null;
  if (earth) {
    earth.mesh.rotation.z = 0.41;
    const moonGeo = new THREE.SphereGeometry(0.22, 24, 16);
    const moonMat = new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 1 });
    disposables.push(moonGeo, moonMat);
    moon = new THREE.Mesh(moonGeo, moonMat);
    scene.add(moon);
  }

  /* ---- Орбиты ---- */
  for (const b of bodies) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xc89b6c, transparent: true, opacity: 0.3 });
    disposables.push(geo, mat);
    scene.add(new THREE.Line(geo, mat));
  }

  /* ---- Пояс астероидов между Марсом и Юпитером ---- */
  const beltCount = 700;
  const beltGeo = new THREE.BufferGeometry();
  const beltPos = new Float32Array(beltCount * 3);
  const mars = bodies.find((b) => b.planet.name === "Mars");
  const jupiter = bodies.find((b) => b.planet.name === "Jupiter");
  const beltInner = (mars?.orbit ?? 10) + 1.2;
  const beltOuter = (jupiter?.orbit ?? 20) - 1.5;
  for (let i = 0; i < beltCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = beltInner + Math.random() * Math.max(0.5, beltOuter - beltInner);
    beltPos[i * 3] = Math.cos(a) * r;
    beltPos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
    beltPos[i * 3 + 2] = Math.sin(a) * r;
  }
  beltGeo.setAttribute("position", new THREE.BufferAttribute(beltPos, 3));
  const beltMat = new THREE.PointsMaterial({ color: 0xa89a88, size: 0.16, sizeAttenuation: true });
  disposables.push(beltGeo, beltMat);
  scene.add(new THREE.Points(beltGeo, beltMat));

  /* ---- Звёзды: разные размеры и оттенки ---- */
  const starCount = 1400;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    [1, 1, 1],
    [0.78, 0.87, 1],
    [1, 0.92, 0.78],
    [1, 0.82, 0.7],
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 110 + Math.random() * 120;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) * 0.6;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = palette[Math.floor(Math.random() * palette.length)];
    starCol[i * 3] = c[0];
    starCol[i * 3 + 1] = c[1];
    starCol[i * 3 + 2] = c[2];
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.7,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
  });
  disposables.push(starGeo, starMat);
  scene.add(new THREE.Points(starGeo, starMat));

  /* ---- Состояние ---- */
  let playing = true;
  let date = new Date();
  let elapsed = 0;
  let selected: string | null = null;
  let hovered: string | null = null;
  let raf = 0;
  let lastFrame = performance.now();
  let hidden = false;
  let lastLabelAt = 0;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-10, -10);
  const positions = calculatePlanetPositions(date);

  const angleOf = (name: string) => positions.find((p) => p.name === name)?.angle ?? 0;

  for (const b of bodies) {
    const a = angleOf(b.planet.name);
    b.mesh.position.set(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit);
  }

  const updateCamera = () => {
    const w = renderer.domElement.clientWidth || 1;
    const h = renderer.domElement.clientHeight || 1;
    camera.aspect = w / h;
    if (camMode === "top") {
      camera.position.set(0, camDist * 1.55, 0.01);
      camera.up.set(0, 0, -1);
    } else if (camMode === "window") {
      camera.position.set(camDist * 0.7, camDist * 0.3, camDist * 0.6);
      camera.up.set(0, 1, 0);
    } else {
      const y = Math.sin(camPitch) * camDist;
      const r = Math.cos(camPitch) * camDist;
      camera.position.set(Math.cos(camYaw) * r, y, Math.sin(camYaw) * r);
      camera.up.set(0, 1, 0);
    }
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    updateCamera();
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hitMeshes, false)[0];
    const name = hit ? (hit.object.userData.planetName as string) : null;
    if (name !== hovered) {
      hovered = name;
      const planet = name ? bodies.find((b) => b.planet.name === name)?.planet ?? null : null;
      handlers.onHoverPlanet(planet);
      canvas.style.cursor = name ? "pointer" : "grab";
    }
  };

  const onClick = () => {
    selected = hovered;
    const planet = hovered ? bodies.find((b) => b.planet.name === hovered)?.planet ?? null : null;
    handlers.onSelectPlanet(planet);
  };

  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  const onDown = (e: PointerEvent) => {
    dragging = true;
    dragX = e.clientX;
    dragY = e.clientY;
    canvas.style.cursor = "grabbing";
  };
  const onUp = () => {
    dragging = false;
    canvas.style.cursor = hovered ? "pointer" : "grab";
  };
  const onDrag = (e: PointerEvent) => {
    if (!dragging) return;
    camYaw -= (e.clientX - dragX) * 0.006;
    camPitch = Math.max(0.12, Math.min(1.4, camPitch + (e.clientY - dragY) * 0.004));
    dragX = e.clientX;
    dragY = e.clientY;
    updateCamera();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    camDist = Math.max(18, Math.min(130, camDist * Math.exp(e.deltaY * 0.0012)));
    updateCamera();
  };

  const onVisibility = () => {
    hidden = document.hidden;
    if (hidden) cancelAnimationFrame(raf);
    else {
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };

  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onUp);
  canvas.addEventListener("pointermove", onDrag);
  canvas.addEventListener("click", onClick);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", resize);

  resize();

  const labelVec = new THREE.Vector3();
  const emitLabels = () => {
    const w = renderer.domElement.clientWidth;
    const h = renderer.domElement.clientHeight;
    const list: PlanetLabel[] = [];
    for (const b of bodies) {
      labelVec.copy(b.mesh.position);
      labelVec.y += b.radius + 0.35;
      labelVec.project(camera);
      const visible = labelVec.z < 1 && labelVec.z > -1;
      list.push({
        name: b.planet.name,
        nameRu: b.planet.nameRu,
        x: (labelVec.x * 0.5 + 0.5) * w,
        y: (-labelVec.y * 0.5 + 0.5) * h,
        visible,
        selected: selected === b.planet.name,
        hovered: hovered === b.planet.name,
      });
    }
    handlers.onLabels(list);
  };

  const tick = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (playing && !hidden) {
      elapsed += dt;
      sun.rotation.y += dt * 0.05;
      glow.scale.setScalar(24 + Math.sin(elapsed * 1.2) * 0.8);

      for (const b of bodies) {
        const base = angleOf(b.planet.name);
        const a = base + elapsed * 0.05 * (1 / Math.sqrt(b.orbit / 8));
        b.mesh.position.set(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit);
        b.mesh.rotation.y += dt * b.spin;

        const isFocus = selected === b.planet.name || hovered === b.planet.name;
        b.material.emissive.setHex(isFocus ? 0x3a2a12 : 0x000000);
      }

      if (earth && moon) {
        const moonA = elapsed * 0.35;
        moon.position.set(
          earth.mesh.position.x + Math.cos(moonA) * (earth.radius + 0.7),
          Math.sin(moonA * 0.4) * 0.18,
          earth.mesh.position.z + Math.sin(moonA) * (earth.radius + 0.7)
        );
      }
    }

    renderer.render(scene, camera);

    if (now - lastLabelAt > 90) {
      lastLabelAt = now;
      emitLabels();
    }

    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    setDate: (d: Date) => {
      date = d;
      elapsed = 0;
      const next = calculatePlanetPositions(d);
      for (const b of bodies) {
        const a = next.find((p) => p.name === b.planet.name)?.angle ?? 0;
        b.mesh.position.set(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit);
      }
    },
    setPlaying: (p: boolean) => {
      playing = p;
    },
    setCamera: (mode) => {
      camMode = mode;
      updateCamera();
    },
    selectPlanet: (name: string | null) => {
      selected = name;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onUp);
      canvas.removeEventListener("pointermove", onDrag);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 235, 170, 0.95)");
  g.addColorStop(0.28, "rgba(255, 200, 90, 0.5)");
  g.addColorStop(0.6, "rgba(255, 160, 50, 0.16)");
  g.addColorStop(1, "rgba(255, 150, 30, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
