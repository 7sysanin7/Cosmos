import * as THREE from "three";
import { PLANETS, PlanetData } from "../data/planets";
import { calculatePlanetPositions } from "../utils/planetPositions";
import { orbitRadius, sceneRadius, textureUrl } from "./planetScene";
import { createUfo } from "./createUfo";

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
  /** Наведение на станцию «Мир». */
  onHoverStation?: (hovered: boolean) => void;
  /** Клик по станции «Мир». */
  onSelectStation?: () => void;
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

  /* ---- Станция «Мир»: модули, солнечные панели, ферма ---- */
  const mir = new THREE.Group();
  const mirMetal = new THREE.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.55, metalness: 0.55 });
  const mirPanel = new THREE.MeshStandardMaterial({
    color: 0x2c5a9a,
    roughness: 0.35,
    metalness: 0.7,
    emissive: 0x0d1c33,
  });
  const mirDark = new THREE.MeshStandardMaterial({ color: 0x8f8c84, roughness: 0.7, metalness: 0.5 });
  disposables.push(mirMetal, mirPanel, mirDark);

  const cyl = (r: number, h: number, mat: THREE.Material) => {
    const g = new THREE.CylinderGeometry(r, r, h, 16);
    disposables.push(g);
    return new THREE.Mesh(g, mat);
  };

  /* центральный модуль «Мир» (главный блок) */
  const core = cyl(0.1, 0.46, mirMetal);
  core.rotation.z = Math.PI / 2;
  mir.add(core);

  /* поперечный модуль «Квант» и его продолжение */
  const quant = cyl(0.085, 0.3, mirMetal);
  quant.rotation.x = Math.PI / 2;
  mir.add(quant);

  /* модули «Квант-2», «Кристалл», «Спектр», «Природа» — по обе стороны */
  const armLine = [0.12, 0.2, 0.28];
  for (const off of armLine) {
    const mod = cyl(0.07, 0.16, mirDark);
    mod.rotation.z = Math.PI / 2;
    mod.position.set(off, 0, 0);
    mir.add(mod);
    const mod2 = cyl(0.07, 0.16, mirDark);
    mod2.rotation.z = Math.PI / 2;
    mod2.position.set(-off, 0, 0);
    mir.add(mod2);
  }

  /* солнечные панели: четыре крыла на штангах */
  const panelGeo = new THREE.BoxGeometry(0.3, 0.015, 0.16);
  disposables.push(panelGeo);
  for (const dir of [-1, 1]) {
    for (const dz of [-1, 1]) {
      const boom = cyl(0.012, 0.12, mirDark);
      boom.rotation.z = Math.PI / 2;
      boom.position.set(dir * 0.26, 0, dz * 0.05);
      mir.add(boom);
      const wing = new THREE.Mesh(panelGeo, mirPanel);
      wing.position.set(dir * 0.4, 0, dz * 0.05);
      mir.add(wing);
    }
  }

  /* радиаторы и стыковочный узел */
  for (const dz of [-1, 1]) {
    const radiator = new THREE.Mesh(panelGeo, mirPanel);
    radiator.position.set(0, dz * 0.1, dz * 0.13);
    radiator.rotation.x = Math.PI / 2;
    radiator.scale.set(0.8, 1, 0.5);
    mir.add(radiator);
  }

  /* антенна на мачте */
  const mast = cyl(0.008, 0.14, mirDark);
  mast.position.set(0.02, 0.14, 0);
  mir.add(mast);
  const dishGeo = new THREE.ConeGeometry(0.05, 0.04, 12, 1, true);
  disposables.push(dishGeo);
  const dish = new THREE.Mesh(dishGeo, mirMetal);
  dish.position.set(0.02, 0.22, 0);
  mir.add(dish);

  mir.scale.setScalar(2.08);
  /* кликабельная зона для наведения: невидимая сфера вокруг станции */
  const mirHitGeo = new THREE.SphereGeometry(0.55, 12, 8);
  const mirHitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(mirHitGeo, mirHitMat);
  const mirHit = new THREE.Mesh(mirHitGeo, mirHitMat);
  mirHit.userData.stationName = "MIR";
  mir.add(mirHit);
  scene.add(mir);

  /* ---- Рой спутников: летают по случайным орбитам ---- */
  interface Satellite {
    group: THREE.Group;
    radius: number;
    speed: number;
    phase: number;
    tiltX: number;
    tiltZ: number;
    spin: number;
  }
  const satellites: Satellite[] = [];
  const satBodyGeo = new THREE.BoxGeometry(0.055, 0.055, 0.075);
  const satWingGeo = new THREE.BoxGeometry(0.16, 0.008, 0.05);
  disposables.push(satBodyGeo, satWingGeo);
  const satBodyMat = new THREE.MeshStandardMaterial({ color: 0xc8c5bc, roughness: 0.5, metalness: 0.6 });
  const satWingMat = new THREE.MeshStandardMaterial({
    color: 0x1f4a86,
    roughness: 0.4,
    metalness: 0.65,
    emissive: 0x0a1628,
  });
  disposables.push(satBodyMat, satWingMat);

  const satCount = 14;
  for (let i = 0; i < satCount; i++) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(satBodyGeo, satBodyMat));
    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(satWingGeo, satWingMat);
      wing.position.x = dir * 0.11;
      group.add(wing);
    }
    scene.add(group);
    satellites.push({
      group,
      radius: 3.4 + Math.random() * 12.5,
      speed: 0.06 + Math.random() * 0.16,
      phase: Math.random() * Math.PI * 2,
      tiltX: (Math.random() - 0.5) * 0.55,
      tiltZ: (Math.random() - 0.5) * 0.55,
      spin: 0.4 + Math.random() * 1.2,
    });
  }

  /* ---- НЛО: изредка пролетает у камеры, уходит вдаль, садится на планеты ---- */
  const ufo = createUfo(scene, disposables);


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

  /**
   * Вид из иллюминатора: корабль идёт по своей орбите медленно,
   * против направления вращения планет, поэтому Солнце и планеты
   * медленно «уплывают» в обратную сторону.
   */
  const windowPose = () => {
    /* фаза оборота корабля вокруг Солнца — знак минус даёт обратный ход */
    const drift = -elapsed * 0.012;
    const radius = camDist * 0.62;
    const px = Math.cos(drift) * radius;
    const pz = Math.sin(drift) * radius;
    /* небольшое покачивание корпуса: корабль не идеально стабилен */
    const bob = Math.sin(elapsed * 0.7) * camDist * 0.012;
    return { px, pz, bob };
  };

  /**
   * Осмотр из иллюминатора: углы обзора складываются с движением корабля.
   * При бездействии взгляд плавно возвращается к центру системы.
   */
  let lookYaw = 0;
  let lookPitch = 0;
  let lookIdle = 0;

  const clampLook = () => {
    lookYaw = Math.max(-1.2, Math.min(1.2, lookYaw));
    lookPitch = Math.max(-0.7, Math.min(0.7, lookPitch));
  };

  const updateCamera = () => {
    const w = renderer.domElement.clientWidth || 1;
    const h = renderer.domElement.clientHeight || 1;
    camera.aspect = w / h;
    if (camMode === "top") {
      camera.position.set(0, camDist * 1.55, 0.01);
      camera.up.set(0, 0, -1);
    } else if (camMode === "window") {
      const { px, pz, bob } = windowPose();
      /* камера чуть выше плоскости эклиптики, смотрит внутрь системы */
      camera.position.set(px, camDist * 0.22 + bob, pz);
      camera.up.set(0, 1, 0);

      /* взгляд в центр системы, повёрнутый на углы осмотра */
      const toCenter = new THREE.Vector3(-px, -(camDist * 0.22 + bob), -pz).normalize();
      const target = toCenter
        .clone()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), lookYaw)
        .applyAxisAngle(
          new THREE.Vector3().crossVectors(toCenter, new THREE.Vector3(0, 1, 0)).normalize(),
          lookPitch
        );
      camera.lookAt(
        camera.position.x + target.x,
        camera.position.y + target.y,
        camera.position.z + target.z
      );
      camera.updateProjectionMatrix();
      return;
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
    const hits = raycaster.intersectObjects([...hitMeshes, mirHit], false);
    const hit = hits[0];
    const isStation = !!hit && hit.object === mirHit;
    const name = hit && !isStation ? (hit.object.userData.planetName as string) : null;
    const nextKey = isStation ? "MIR" : name;
    if (nextKey !== hovered) {
      hovered = nextKey;
      const planet = name ? bodies.find((b) => b.planet.name === name)?.planet ?? null : null;
      handlers.onHoverPlanet(planet);
      handlers.onHoverStation?.(isStation);
      canvas.style.cursor = nextKey ? "pointer" : "grab";
    }
  };

  const onClick = () => {
    if (hovered === "MIR") {
      handlers.onSelectStation?.();
      return;
    }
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
    const dx = e.clientX - dragX;
    const dy = e.clientY - dragY;
    if (camMode === "window") {
      /* осмотр из иллюминатора: только поворот взгляда, корабль летит дальше.
         Вертикаль инвертирована — движение мыши вниз смотрит вверх. */
      lookYaw += dx * 0.005;
      lookPitch -= dy * 0.004;
      clampLook();
      lookIdle = 0;
    } else {
      camYaw -= dx * 0.006;
      camPitch = Math.max(0.12, Math.min(1.4, camPitch + dy * 0.004));
    }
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

      /* Осмотр из иллюминатора: если мышь отпущена, взгляд плавно
         возвращается к центру системы, а корабль продолжает свой ход. */
      if (camMode === "window") {
        if (!dragging) {
          lookIdle += dt;
          if (lookIdle > 1.6) {
            const k = Math.min(1, dt * 0.9);
            lookYaw += (0 - lookYaw) * k;
            lookPitch += (0 - lookPitch) * k;
            updateCamera();
          }
        }
      }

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

        /* Станция «Мир» облетает Землю соразмерно ей и заметно вращается. */
        const mirA = elapsed * 0.55 + 1.4;
        const mirR = earth.radius * 1.75 + 0.35;
        mir.position.set(
          earth.mesh.position.x + Math.cos(mirA) * mirR,
          Math.sin(mirA * 1.7) * 0.3 + 0.16,
          earth.mesh.position.z + Math.sin(mirA) * mirR
        );
        mir.rotation.y += dt * 0.55;
        mir.rotation.z = Math.sin(elapsed * 0.5) * 0.18;
      }

      /* Спутники: каждый по своей наклонённой орбите вокруг Солнца. */
      for (const s of satellites) {
        const a = s.phase + elapsed * s.speed;
        const x = Math.cos(a) * s.radius;
        const z = Math.sin(a) * s.radius;
        const y = Math.sin(a + s.phase) * s.radius * s.tiltX;
        s.group.position.set(x, y, z * (1 - Math.abs(s.tiltZ) * 0.35));
        s.group.rotation.y += dt * s.spin;
        s.group.rotation.z = Math.sin(elapsed * 0.6 + s.phase) * 0.25;
      }

      /* НЛО: свой цикл — подлёт, уход вдаль, посадка, исчезновение, взлёт. */
      ufo.update(dt, elapsed, {
        camera: { x: camera.position.x, y: camera.position.y, z: camera.position.z },
        planets: bodies.map((b) => ({
          name: b.planet.name,
          position: {
            x: b.mesh.position.x,
            y: b.mesh.position.y,
            z: b.mesh.position.z,
          },
          radius: b.radius,
        })),
        playing: true,
      });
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
