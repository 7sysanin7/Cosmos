import * as THREE from "three";

/**
 * НЛО для 3D-сцены Солнечной системы.
 *
 * Жизненный цикл тарелки:
 *  approach — выныривает из дали и подлетает к камере (всегда с новой стороны);
 *  zoom     — резко уходит вдаль, уменьшаясь в перспективе;
 *  travel   — летит к выбранной планете;
 *  land     — садится на её поверхность;
 *  hidden   — исчезает;
 *  takeoff  — взлетает и уходит из кадра.
 *
 * Близкий пролёт у камеры случается не чаще, чем раз в 5 минут,
 * остальные посадки идут рандомно и без подлёта к экрану.
 */

export type UfoPhase =
  | "idle"
  | "approach"
  | "zoom"
  | "travel"
  | "land"
  | "hidden"
  | "takeoff";

interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export interface UfoHandle {
  update: (dt: number, elapsed: number, ctx: UfoContext) => void;
  dispose: () => void;
}

export interface UfoContext {
  /** Позиция камеры в мировых координатах. */
  camera: Vector3Like;
  /** Текущие позиции планет: имя → центр и радиус. */
  planets: { name: string; position: Vector3Like; radius: number }[];
  /** Идёт ли анимация (на паузе НЛО замирает). */
  playing: boolean;
}

const CLOSE_FLY_MIN_INTERVAL = 5 * 60; // секунд модельного времени между близкими пролётами
const CLOSE_FLY_CHANCE = 0.35; // доля циклов, где тарелка подлетает к экрану

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function createUfo(scene: THREE.Scene, disposables: any[]): UfoHandle {
  const group = new THREE.Group();

  /* корпус: сплющенный диск */
  const hullGeo = new THREE.SphereGeometry(0.5, 32, 16);
  hullGeo.scale(1, 0.32, 1);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x9aa7b5,
    roughness: 0.35,
    metalness: 0.85,
    emissive: 0x1a2633,
  });
  disposables.push(hullGeo, hullMat);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  group.add(hull);

  /* обод-иллюминаторы: кольцо огней по краю */
  const ringGeo = new THREE.TorusGeometry(0.5, 0.045, 12, 40);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x2a3a4a,
    roughness: 0.4,
    metalness: 0.8,
  });
  disposables.push(ringGeo, ringMat);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const lightMat = new THREE.MeshStandardMaterial({
    color: 0x7dfcd4,
    emissive: 0x33f0c0,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });
  disposables.push(lightMat);
  const lights: THREE.Mesh[] = [];
  const dotGeo = new THREE.SphereGeometry(0.05, 8, 6);
  disposables.push(dotGeo);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const dot = new THREE.Mesh(dotGeo, lightMat);
    dot.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
    group.add(dot);
    lights.push(dot);
  }

  /* купол кабины */
  const domeGeo = new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x8fe8ff,
    emissive: 0x2ea8d8,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.3,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(domeGeo, domeMat);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.y = 0.1;
  group.add(dome);

  /* нижний прожектор */
  const beamGeo = new THREE.ConeGeometry(0.34, 1.1, 20, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7dfcd4,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(beamGeo, beamMat);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = -0.62;
  beam.rotation.x = Math.PI;
  group.add(beam);

  group.visible = false;
  scene.add(group);

  /* ---- состояние цикла ---- */
  let phase: UfoPhase = "idle";
  let phaseTime = 0;
  let phaseDuration = 0;
  let waitTime = 12 + Math.random() * 20;
  let lastCloseFly = -CLOSE_FLY_MIN_INTERVAL; // можно летать близко сразу
  let closeFly = false;

  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const control = new THREE.Vector3();
  let targetPlanet: { name: string; position: Vector3Like; radius: number } | null = null;
  let planetIndex = 0;

  const setPhase = (next: UfoPhase, duration: number) => {
    phase = next;
    phaseTime = 0;
    phaseDuration = duration;
  };

  /** Точка рядом с камерой, но со сдвигом вбок — тарелка «выныривает» на экран. */
  const cameraNearPoint = (camera: Vector3Like, side: number) => {
    const depth = 9 + Math.random() * 4;
    const lateral = (side >= 0 ? 1 : -1) * (7 + Math.random() * 5);
    const vertical = (Math.random() - 0.5) * 6;
    return new THREE.Vector3(camera.x + lateral, camera.y + vertical, camera.z + depth);
  };

  /** Стартовая точка: всегда с новой стороны, далеко от камеры. */
  const spawnFarPoint = (planets: UfoContext["planets"]) => {
    const base = planets.length ? planets[Math.floor(Math.random() * planets.length)].position : { x: 0, z: 0 };
    const angle = Math.random() * Math.PI * 2;
    const dist = 55 + Math.random() * 45;
    return new THREE.Vector3(
      base.x + Math.cos(angle) * dist,
      (Math.random() - 0.5) * 40,
      base.z + Math.sin(angle) * dist
    );
  };

  const startCycle = (elapsed: number, ctx: UfoContext) => {
    if (!ctx.planets.length) return;
    planetIndex = Math.floor(Math.random() * ctx.planets.length);
    targetPlanet = ctx.planets[planetIndex];

    /* Близкий пролёт — не чаще раза в 5 минут и только часть циклов. */
    const mayCloseFly = elapsed - lastCloseFly >= CLOSE_FLY_MIN_INTERVAL;
    closeFly = mayCloseFly && Math.random() < CLOSE_FLY_CHANCE;

    const far = spawnFarPoint(ctx.planets);
    group.position.copy(far);
    group.visible = true;
    group.scale.setScalar(0.9);

    if (closeFly) {
      lastCloseFly = elapsed;
      from.copy(far);
      to.copy(cameraNearPoint(ctx.camera, Math.random() < 0.5 ? -1 : 1));
      control.set(
        (from.x + to.x) / 2 + (Math.random() - 0.5) * 20,
        (from.y + to.y) / 2 + 8,
        (from.z + to.z) / 2
      );
      setPhase("approach", 3.6);
    } else {
      /* Просто появляется вдали и уходит к планете. */
      to.copy(targetPlanet.position).add(new THREE.Vector3(0, targetPlanet.radius * 1.1, 0));
      control.copy(from);
      setPhase("travel", 6);
    }
  };

  const update = (dt: number, elapsed: number, ctx: UfoContext) => {
    if (!ctx.playing) return;

    /* мигание огней и прожектора */
    if (group.visible) {
      const pulse = 0.6 + 0.4 * Math.sin(elapsed * 6);
      lightMat.emissiveIntensity = 1.2 + pulse * 2.2;
      group.rotation.y += dt * 1.6;
      beamMat.opacity = phase === "land" ? 0.22 + 0.1 * Math.sin(elapsed * 5) : 0;

      /* наведение на планету, пока она движется по орбите */
      if (targetPlanet) {
        const fresh = ctx.planets.find((p) => p.name === targetPlanet!.name);
        if (fresh) targetPlanet = fresh;
      }
    }

    phaseTime += dt;

    switch (phase) {
      case "idle": {
        waitTime -= dt;
        if (waitTime <= 0) startCycle(elapsed, ctx);
        break;
      }

      case "approach": {
        const t = Math.min(1, phaseTime / phaseDuration);
        const e = easeInOut(t);
        /* квадратичная кривая Безье: плавный вход на экран */
        const a = from.clone().lerp(control, e);
        const b = control.clone().lerp(to, e);
        group.position.copy(a.lerp(b, e));
        const scale = lerp(0.7, 3.4, e);
        group.scale.setScalar(scale);
        if (t >= 1) {
          /* резкий уход вдаль */
          from.copy(group.position);
          const away = new THREE.Vector3(
            ctx.camera.x - from.x,
            ctx.camera.y - from.y,
            ctx.camera.z - from.z
          )
            .normalize()
            .multiplyScalar(-70);
          to.copy(from).add(away);
          setPhase("zoom", 1.1);
        }
        break;
      }

      case "zoom": {
        const t = Math.min(1, phaseTime / phaseDuration);
        const e = t * t; // разгон — эффект «прыжка в гипер»
        group.position.lerpVectors(from, to, e);
        group.scale.setScalar(lerp(3.4, 0.35, e));
        if (t >= 1) {
          from.copy(group.position);
          to.copy(targetPlanet!.position).add(
            new THREE.Vector3(0, targetPlanet!.radius + 0.6, 0)
          );
          setPhase("travel", 4.2);
        }
        break;
      }

      case "travel": {
        const t = Math.min(1, phaseTime / phaseDuration);
        const e = easeInOut(t);
        const dest = to.clone();
        if (targetPlanet) {
          dest.copy(targetPlanet.position).add(
            new THREE.Vector3(0, targetPlanet.radius + 0.45, 0)
          );
        }
        group.position.lerpVectors(from, dest, e);
        group.scale.setScalar(lerp(0.8, 1.5, e));
        if (t >= 1) setPhase("land", 3.4);
        break;
      }

      case "land": {
        const t = Math.min(1, phaseTime / phaseDuration);
        if (targetPlanet) {
          /* садится на поверхность и мягко покачивается */
          const surfaceY = targetPlanet.position.y + targetPlanet.radius * 0.98;
          group.position.set(
            targetPlanet.position.x,
            lerp(group.position.y, surfaceY, Math.min(1, dt * 3)),
            targetPlanet.position.z
          );
        }
        group.scale.setScalar(1.3 * (1 - 0.35 * t));
        if (t >= 1) {
          group.visible = false;
          setPhase("hidden", 2.2);
        }
        break;
      }

      case "hidden": {
        if (phaseTime >= phaseDuration) {
          group.visible = true;
          group.scale.setScalar(0.5);
          if (targetPlanet) {
            group.position.set(
              targetPlanet.position.x,
              targetPlanet.position.y + targetPlanet.radius + 0.4,
              targetPlanet.position.z
            );
          }
          from.copy(group.position);
          const away = new THREE.Vector3(
            (Math.random() - 0.5) * 80,
            18 + Math.random() * 22,
            (Math.random() - 0.5) * 80
          );
          to.copy(from).add(away);
          setPhase("takeoff", 2.8);
        }
        break;
      }

      case "takeoff": {
        const t = Math.min(1, phaseTime / phaseDuration);
        const e = t * t;
        group.position.lerpVectors(from, to, e);
        group.scale.setScalar(lerp(1.1, 0.2, e));
        if (t >= 1) {
          group.visible = false;
          waitTime = 25 + Math.random() * 45;
          setPhase("idle", 0);
        }
        break;
      }
    }
  };

  const dispose = () => {
    scene.remove(group);
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
  };

  return { update, dispose };
}
