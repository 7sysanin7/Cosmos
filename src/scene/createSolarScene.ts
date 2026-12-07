import * as THREE from "three";
import { PLANETS, PlanetData } from "../data/planets";
import { orbitRadius, sceneRadius, sunAngleFor, textureUrl } from "./planetScene";

export interface SceneHandlers {
  onSelectPlanet: (planet: PlanetData | null) => void;
  onHoverPlanet: (planet: PlanetData | null) => void;
}

export interface SceneHandle {
  setDate: (date: Date) => void;
  setPlaying: (playing: boolean) => void;
  setCamera: (mode: "top" | "perspective" | "window") => void;
  selectPlanet: (name: string | null) => void;
  dispose: () => void;
  screenshotlessSize: () => { w: number; h: number };
}

const PLANET_POSITIONS: { planet: PlanetData; radius: number; orbit: number }[] = PLANETS.map((planet, i) => ({
  planet,
  radius: sceneRadius(planet),
  orbit: orbitRadius(planet, i),
}));

export function createSolarScene(
  canvas: HTMLCanvasElement,
  handlers: SceneHandlers
): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0f16");

  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 500);
  let camMode: "top" | "perspective" | "window" = "perspective";
  let camDist = 46;
  let camYaw = -0.35;
  let camPitch = 0.85;

  const loader = new THREE.TextureLoader();
  const disposables: { dispose: () => void }[] = [];

  const ambient = new THREE.AmbientLight(0xffffff, 1.1);
  scene.add(ambient);
  /* Свет без distance/decay: планеты на дальних орбитах не должны чернеть. */
  const sunLight = new THREE.PointLight(0xfff2d0, 3.2, 0, 0);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);
  const fillLight = new THREE.DirectionalLight(0xfdf7ea, 0.55);
  fillLight.position.set(8, 12, 10);
  scene.add(fillLight);

  /* Солнце */
  const sunTexture = loader.load(textureUrl("Sun"));
  sunTexture.colorSpace = THREE.SRGBColorSpace;
  disposables.push(sunTexture);
  const sunMat = new THREE.MeshBasicMaterial({ map: sunTexture });
  disposables.push(sunMat);
  const sunGeo = new THREE.SphereGeometry(3.2, 48, 48);
  disposables.push(sunGeo);
  const sun = new THREE.Mesh(sunGeo, sunMat);
  scene.add(sun);

  const glowTex = makeGlowTexture();
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffc93c,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.push(glowTex, glowMat);
  const glow = new THREE.Sprite(glowMat);
  glow.scale.set(22, 22, 1);
  glow.renderOrder = 1;
  scene.add(glow);

  /* Планеты */
  interface Body {
    planet: PlanetData;
    mesh: THREE.Mesh;
    material: THREE.MeshStandardMaterial;
    orbit: number;
    radius: number;
    angle: number;
    baseAngle: number;
    spin: number;
  }
  const bodies: Body[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  for (const item of PLANET_POSITIONS) {
    const tex = loader.load(textureUrl(item.planet.name));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    disposables.push(tex);

    const material = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.92,
      metalness: 0,
    });
    disposables.push(material);
    const geo = new THREE.SphereGeometry(item.radius, 48, 32);
    disposables.push(geo);
    const mesh = new THREE.Mesh(geo, material);
    mesh.userData.planetName = item.planet.name;
    scene.add(mesh);
    hitMeshes.push(mesh);

    let spin = 0.12 / Math.max(0.4, item.radius);
    bodies.push({
      planet: item.planet,
      mesh,
      material,
      orbit: item.orbit,
      radius: item.radius,
      angle: 0,
      baseAngle: 0,
      spin,
    });
  }

  /* Кольца Сатурна — мультяшные, плоские и яркие */
  const saturn = bodies.find((b) => b.planet.name === "Saturn");
  if (saturn) {
    const ringGeo = new THREE.RingGeometry(saturn.radius * 1.35, saturn.radius * 2.25, 64);
    disposables.push(ringGeo);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe8c987,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    disposables.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2 - 0.28;
    saturn.mesh.add(ring);
  }

  /* Ось наклона Земли */
  const earth = bodies.find((b) => b.planet.name === "Earth");
  if (earth) earth.mesh.rotation.z = 0.41;

  /* Орбиты */
  for (const b of bodies) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xc89b6c, transparent: true, opacity: 0.35 });
    disposables.push(geo, mat);
    scene.add(new THREE.Line(geo, mat));
  }

  /* Звёзды */
  const starGeo = new THREE.BufferGeometry();
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 90 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xf2ede3, size: 0.55, sizeAttenuation: true });
  disposables.push(starGeo, starMat);
  scene.add(new THREE.Points(starGeo, starMat));

  /* Состояние сцены */
  let playing = true;
  let date = new Date();
  let elapsed = 0;
  let selected: string | null = null;
  let hovered: string | null = null;
  let raf = 0;
  let lastFrame = performance.now();
  let hidden = false;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2(-10, -10);

  const applyAngles = () => {
    for (const b of bodies) {
      const a = sunAngleFor(b.planet.name, date);
      b.baseAngle = a;
      b.angle = a;
      b.mesh.position.set(Math.cos(a) * b.orbit, 0, Math.sin(a) * b.orbit);
    }
  };
  applyAngles();

  const updateCamera = () => {
    const aspect = renderer.domElement.clientWidth / Math.max(1, renderer.domElement.clientHeight);
    camera.aspect = aspect;

    if (camMode === "top") {
      camera.position.set(0, camDist * 1.5, 0.01);
      camera.up.set(0, 0, -1);
    } else if (camMode === "window") {
      camera.position.set(camDist * 0.55, camDist * 0.35, camDist * 0.55);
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
    const planet = hovered ? bodies.find((b) => b.planet.name === hovered)?.planet ?? null : null;
    selected = hovered;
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
    camPitch = Math.max(0.18, Math.min(1.35, camPitch + (e.clientY - dragY) * 0.004));
    dragX = e.clientX;
    dragY = e.clientY;
    updateCamera();
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    camDist = Math.max(16, Math.min(110, camDist * Math.exp(e.deltaY * 0.0012)));
    updateCamera();
  };

  const onVisibility = () => {
    hidden = document.hidden;
    if (hidden) cancelAnimationFrame(raf);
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

  const tick = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;

    if (playing && !hidden) {
      elapsed += dt;
      sun.rotation.y += dt * 0.06;
      for (const b of bodies) {
        b.angle = b.baseAngle + elapsed * 0.055 * (1 / Math.sqrt(b.orbit / 7));
        b.mesh.position.set(Math.cos(b.angle) * b.orbit, 0, Math.sin(b.angle) * b.orbit);
        b.mesh.rotation.y += dt * b.spin;
        if (selected === b.planet.name || hovered === b.planet.name) {
          b.material.emissive = new THREE.Color(0x3a2a12);
        } else {
          b.material.emissive = new THREE.Color(0x000000);
        }
      }
      glow.scale.setScalar(22 + Math.sin(elapsed * 1.4) * 0.6);
    }

    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    setDate: (d: Date) => {
      date = d;
      elapsed = 0;
      applyAngles();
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
      const planet = name ? bodies.find((b) => b.planet.name === name)?.planet ?? null : null;
      handlers.onSelectPlanet(planet);
    },
    screenshotlessSize: () => ({ w: renderer.domElement.clientWidth, h: renderer.domElement.clientHeight }),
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
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 220, 120, 0.95)");
  g.addColorStop(0.35, "rgba(255, 180, 60, 0.45)");
  g.addColorStop(1, "rgba(255, 150, 30, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
