import { useRef, useEffect, useCallback, useState } from "react";
import { PLANETS, PlanetData } from "../data/planets";
import { calculatePlanetPositions, PlanetRealPosition } from "../utils/planetPositions";
import { COMETS, CometData } from "../data/comets";
import { PLANET_MOONS } from "../data/moonsProbes";
import { usePlanetTextures } from "../hooks/usePlanetTextures";

interface SolarSystemCanvasProps {
  isPlaying: boolean;
  speed: number;
  selectedPlanet: PlanetData | null;
  onSelectPlanet: (planet: PlanetData | null) => void;
  hoveredPlanet: PlanetData | null;
  onHoverPlanet: (planet: PlanetData | null) => void;
  useRealPositions: boolean;
  currentDate: Date;
  seekDate?: Date | null;
}

export type CameraMode = "top" | "perspective" | "window" | "firstperson";

const ANIMATION_DAYS_PER_SECOND = 6;

const CAMERA_PRESETS: Record<CameraMode, { elev: number; yaw: number; dist: number; focal: number }> = {
  top: { elev: 88, yaw: 0, dist: 1150, focal: 0.78 },
  perspective: { elev: 34, yaw: -20, dist: 1050, focal: 0.80 },
  window: { elev: 11, yaw: 12, dist: 1200, focal: 0.92 },
  firstperson: { elev: 7, yaw: 38, dist: 700, focal: 1.15 },
};

interface Camera {
  camPos: [number, number, number];
  xc: [number, number, number];
  yc: [number, number, number];
  zc: [number, number, number];
  focal: number;
  cx: number;
  cy: number;
  dist: number;
}

function norm(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a: [number, number, number], b: [number, number, number]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: [number, number, number], b: [number, number, number]) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function makeCamera(
  mode: CameraMode,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number
): Camera {
  const preset = CAMERA_PRESETS[mode];
  const elev = (preset.elev * Math.PI) / 180;
  const yaw = (preset.yaw * Math.PI) / 180;
  const dist = preset.dist;

  const dir: [number, number, number] = [
    Math.sin(yaw) * Math.cos(elev),
    -Math.cos(yaw) * Math.cos(elev),
    Math.sin(elev),
  ];
  const target: [number, number, number] = [panX, panY, 0];
  const camPos: [number, number, number] = [
    target[0] + dir[0] * dist,
    target[1] + dir[1] * dist,
    target[2] + dir[2] * dist,
  ];
  const zc = norm(dir);
  const upw: [number, number, number] = Math.abs(zc[2]) > 0.985 ? [0, 1, 0] : [0, 0, 1];
  const xc = norm(cross(upw, zc));
  const yc = cross(zc, xc);

  return {
    camPos,
    xc,
    yc,
    zc,
    focal: Math.min(width, height) * preset.focal * zoom,
    cx: width / 2,
    cy: height / 2,
    dist,
  };
}

interface Projected {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

function project(camera: Camera, x: number, y: number, z = 0): Projected | null {
  const v: [number, number, number] = [x - camera.camPos[0], y - camera.camPos[1], z - camera.camPos[2]];
  const depth = -dot(v, camera.zc);
  if (depth < 20) return null;
  return {
    x: camera.cx + (camera.focal * dot(v, camera.xc)) / depth,
    y: camera.cy - (camera.focal * dot(v, camera.yc)) / depth,
    depth,
    scale: camera.focal / depth,
  };
}

type Hit =
  | { kind: "planet"; planet: PlanetData; x: number; y: number; r: number }
  | { kind: "comet"; comet: CometData; x: number; y: number };

interface TooltipState {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  fact: string;
  color: string;
}

const COMET_ORBITS: Record<string, { a: number; tilt: number; speed: number }> = {
  halley: { a: 236, tilt: 0.52, speed: 0.55 },
  encke: { a: 158, tilt: 0.18, speed: 0.95 },
  neowise: { a: 268, tilt: 0.62, speed: 0.42 },
  churyumov: { a: 196, tilt: 0.34, speed: 0.68 },
  lovejoy: { a: 286, tilt: 0.75, speed: 0.36 },
};

function cometWorldPosition(comet: CometData, simDays: number) {
  const cfg = COMET_ORBITS[comet.id] ?? { a: 220, tilt: 0.4, speed: 0.5 };
  const e = Math.min(0.92, comet.eccentricity);
  const theta = comet.phase * Math.PI * 2 + simDays * 0.0055 * cfg.speed;
  const r = Math.max(38, (cfg.a * (1 - e * e)) / (1 + e * Math.cos(theta)));
  return {
    x: Math.cos(theta) * r,
    y: Math.sin(theta) * r * Math.cos(cfg.tilt),
    z: Math.sin(theta) * r * Math.sin(cfg.tilt) * 0.55,
    theta,
    r,
  };
}

export default function SolarSystemCanvas({
  isPlaying,
  speed,
  selectedPlanet,
  onSelectPlanet,
  hoveredPlanet,
  onHoverPlanet,
  useRealPositions,
  currentDate,
  seekDate,
}: SolarSystemCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const simDaysRef = useRef(0);
  const simDateRef = useRef<Date>(new Date(currentDate));
  const starsRef = useRef<{ x: number; y: number; z: number; size: number; opacity: number }[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const realPositionsRef = useRef<PlanetRealPosition[]>([]);
  const layoutRef = useRef<Hit[]>([]);

  const [zoomLevel, setZoomLevel] = useState(1);
  const [cameraMode, setCameraMode] = useState<CameraMode>("perspective");
  const zoomRef = useRef(1);
  const camModeRef = useRef<CameraMode>("perspective");
  const panRef = useRef({ x: 0, y: 0 });
  const [cometFocus, setCometFocus] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const textures = usePlanetTextures();
  const texturesRef = useRef(textures);
  const angleRef = useRef(0);

  useEffect(() => {
    zoomRef.current = zoomLevel;
  }, [zoomLevel]);
  useEffect(() => {
    camModeRef.current = cameraMode;
  }, [cameraMode]);
  useEffect(() => {
    texturesRef.current = textures;
  }, [textures]);

  const generateStars = useCallback((width: number, height: number) => {
    const stars = [];
    for (let i = 0; i < 520; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random(),
        size: Math.random() * 1.8 + 0.3,
        opacity: Math.random() * 0.7 + 0.3,
      });
    }
    starsRef.current = stars;
  }, []);

  const drawPlanet = (
    ctx: CanvasRenderingContext2D,
    planet: PlanetData,
    x: number,
    y: number,
    radius: number,
    isSelected: boolean,
    isHovered: boolean,
    angle: number,
    sunX: number,
    sunY: number
  ) => {
    if (isSelected || isHovered) {
      const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 3);
      glow.addColorStop(0, `${planet.color}55`);
      glow.addColorStop(1, "transparent");
      ctx.beginPath();
      ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }

    if (planet.name === "Saturn") {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 2.1, radius * 0.55, -0.3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(232, 208, 136, 0.55)";
      ctx.lineWidth = Math.max(1.4, radius * 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x, y, radius * 1.7, radius * 0.42, -0.3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(200, 180, 120, 0.35)";
      ctx.lineWidth = Math.max(0.8, radius * 0.12);
      ctx.stroke();
      ctx.restore();
    }

    const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
    gradient.addColorStop(0, planet.gradient[0]);
    gradient.addColorStop(1, planet.gradient[1]);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    const texture = texturesRef.current?.[planet.name];
    const earthRotation = angleRef.current;

    if (texture) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.clip();

      const texSize = texture.width;
      const shift = ((earthRotation * 0.02) % 1) * texSize;
      const drawWidth = Math.max(radius * 3.2, texSize * 0.12);
      const step = drawWidth - 1;

      for (let offset = -shift - drawWidth; offset < radius * 2 + drawWidth; offset += step) {
        ctx.drawImage(texture, x - radius + offset, y - radius, drawWidth, radius * 2);
      }

      const limb = ctx.createRadialGradient(
        x - radius * 0.25,
        y - radius * 0.3,
        radius * 0.1,
        x,
        y,
        radius * 1.05
      );
      limb.addColorStop(0, "rgba(255,255,255,0.10)");
      limb.addColorStop(0.72, "rgba(0,0,0,0)");
      limb.addColorStop(1, "rgba(0,0,0,0.45)");
      ctx.fillStyle = limb;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      ctx.restore();
    }

    const sunAng = Math.atan2(sunY - y, sunX - x);
    const shade = ctx.createLinearGradient(
      x - Math.cos(sunAng) * radius,
      y - Math.sin(sunAng) * radius,
      x + Math.cos(sunAng) * radius,
      y + Math.sin(sunAng) * radius
    );
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(0.5, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,4,20,0.7)");
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = shade;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    if (planet.name === "Earth") {
      for (let i = 0; i < 4; i++) {
        const phase = ((angle * 0.05 + i * 0.55) % 1 + 1) % 1;
        const px = x + (phase * 2 - 1) * radius * 0.95;
        const py = y + (i - 1.5) * radius * 0.42;
        const edge = Math.cos(((Math.PI / 2) * (px - x)) / radius);
        ctx.beginPath();
        ctx.ellipse(px, py, radius * 0.32 * Math.max(0.15, edge), radius * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(52, 190, 80, 0.55)";
        ctx.fill();
      }
    }

    if (planet.name === "Jupiter" && radius > 7) {
      for (let i = -2; i <= 2; i++) {
        const bandY = y + i * radius * 0.3;
        ctx.beginPath();
        ctx.moveTo(x - radius * 0.85, bandY);
        ctx.lineTo(x + radius * 0.85, bandY);
        ctx.strokeStyle = `rgba(160, 100, 50, ${0.14 + Math.abs(i) * 0.05})`;
        ctx.lineWidth = Math.max(0.6, radius * 0.09);
        ctx.stroke();
      }
    }
    ctx.restore();

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(165, 180, 252, 0.9)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const labelSize = Math.round(Math.min(17, Math.max(10, 9 + zoomRef.current * 2)));
    if (isHovered || isSelected || zoomRef.current > 1.15) {
      drawLabel(ctx, planet.nameRu, x, y - radius - labelSize * 0.9, labelSize, isSelected ? "#c7d2fe" : "#ffffff");
    }
  };

  const draw = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = sizeRef.current;
      const delta = timestamp - lastTimeRef.current;
      lastTimeRef.current = timestamp;

      if (isPlaying) {
        if (useRealPositions) {
          simDateRef.current = new Date(simDateRef.current.getTime() + delta);
          simDaysRef.current += delta / 86400000;
        } else {
          simDaysRef.current += (delta / 1000) * speed * ANIMATION_DAYS_PER_SECOND;
        }
      }

      if (useRealPositions) {
        realPositionsRef.current = calculatePlanetPositions(simDateRef.current);
      }

      const zoom = zoomRef.current;
      const camera = makeCamera(camModeRef.current, width, height, zoom, panRef.current.x, panRef.current.y);
      const hits: Hit[] = [];

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#0a0f16";
      ctx.fillRect(0, 0, width, height);

      const nebula1 = ctx.createRadialGradient(width * 0.2, height * 0.3, 0, width * 0.2, height * 0.3, width * 0.45);
      nebula1.addColorStop(0, "rgba(22, 32, 43, 0.55)");
      nebula1.addColorStop(1, "transparent");
      ctx.fillStyle = nebula1;
      ctx.fillRect(0, 0, width, height);

      const nebula2 = ctx.createRadialGradient(width * 0.82, height * 0.72, 0, width * 0.82, height * 0.72, width * 0.34);
      nebula2.addColorStop(0, "rgba(200, 155, 108, 0.07)");
      nebula2.addColorStop(1, "transparent");
      ctx.fillStyle = nebula2;
      ctx.fillRect(0, 0, width, height);

      const time = timestamp / 1000;
      starsRef.current.forEach((star) => {
        const twinkle = Math.sin(time * 1.4 + star.z * 12) * 0.3 + 0.7;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity * twinkle})`;
        ctx.fill();
      });

      const sunProj = project(camera, 0, 0, 0);
      const sunScreen = sunProj ?? { x: width / 2, y: height / 2, depth: camera.dist, scale: 1 };

      // orbit paths
      PLANETS.forEach((planet) => {
        ctx.beginPath();
        let started = false;
        for (let s = 0; s <= 96; s++) {
          const a = (s / 96) * Math.PI * 2;
          const p = project(camera, Math.cos(a) * planet.displayDistance, Math.sin(a) * planet.displayDistance, 0);
          if (!p) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(p.x, p.y);
            started = true;
          } else {
            ctx.lineTo(p.x, p.y);
          }
        }
        const isHighlighted = selectedPlanet === planet || hoveredPlanet === planet;
        ctx.strokeStyle = isHighlighted ? "rgba(232, 163, 61, 0.55)" : "rgba(200, 155, 108, 0.16)";
        ctx.lineWidth = isHighlighted ? 1.4 : 0.8;
        ctx.stroke();
      });

      // planet world positions
      const planetPositions = PLANETS.map((planet, index) => {
        let angle: number;
        if (useRealPositions && realPositionsRef.current.length > 0) {
          const pos = realPositionsRef.current[index];
          angle = pos ? pos.angle : (index * Math.PI) / 2;
        } else {
          angle = (index * 0.82) + (simDaysRef.current / planet.orbitalPeriod) * Math.PI * 2;
        }
        const x = Math.cos(angle) * planet.displayDistance;
        const y = Math.sin(angle) * planet.displayDistance;
        const proj = project(camera, x, y, 0);
        return { planet, angle, x, y, proj };
      });

      // sun
      if (sunProj) {
        const sunR = Math.max(10, 16 * sunProj.scale);
        const glow = ctx.createRadialGradient(sunProj.x, sunProj.y, 0, sunProj.x, sunProj.y, sunR * 4.2);
        glow.addColorStop(0, "rgba(253, 184, 19, 0.42)");
        glow.addColorStop(0.35, "rgba(253, 184, 19, 0.16)");
        glow.addColorStop(1, "rgba(253, 184, 19, 0)");
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunR * 4.2, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        const sunGradient = ctx.createRadialGradient(
          sunProj.x - sunR * 0.2,
          sunProj.y - sunR * 0.2,
          0,
          sunProj.x,
          sunProj.y,
          sunR
        );
        sunGradient.addColorStop(0, "#fff8e0");
        sunGradient.addColorStop(0.25, "#FDB813");
        sunGradient.addColorStop(0.7, "#FF8C00");
        sunGradient.addColorStop(1, "#cc4400");
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunR, 0, Math.PI * 2);
        ctx.fillStyle = sunGradient;
        ctx.fill();
        drawLabel(ctx, "Солнце", sunProj.x, sunProj.y - sunR - 12, 12, "#ffe9a8");
      }

      // draw planets sorted far -> near
      const ordered = [...planetPositions].sort((a, b) => {
        const da = a.proj ? a.proj.depth : Infinity;
        const db = b.proj ? b.proj.depth : Infinity;
        return db - da;
      });

      ordered.forEach(({ planet, angle, proj }) => {
        if (!proj) return;
        const radius = Math.max(4, planet.displayRadius * proj.scale * 1.9);
        drawPlanet(
          ctx,
          planet,
          proj.x,
          proj.y,
          radius,
          selectedPlanet === planet,
          hoveredPlanet === planet,
          angle,
          sunScreen.x,
          sunScreen.y
        );
        hits.push({ kind: "planet", planet, x: proj.x, y: proj.y, r: Math.max(radius + 12, 18) });

        // moons
        const moons = PLANET_MOONS[planet.name] ?? [];
        if (moons.length && zoom > 1.5) {
          moons.forEach((moon, mi) => {
            const orbitR = radius + 16 + mi * 11;
            const a = (simDaysRef.current / moon.periodDays) * Math.PI * 2 + mi * 1.7;
            const mx = proj.x + Math.cos(a) * orbitR;
            const my = proj.y + Math.sin(a) * orbitR * 0.42;
            if (zoom > 2) {
              ctx.beginPath();
              ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = moon.color;
              ctx.fill();
            }
            if (zoom > 2.6) {
              drawLabel(ctx, moon.name, mx, my - 8, 9, "rgba(220,230,245,0.9)");
            }
          });
        }
      });

      // comets
      const cometHits: Hit[] = [];
      COMETS.forEach((comet) => {
        const pos = cometWorldPosition(comet, simDaysRef.current);
        const proj = project(camera, pos.x, pos.y, pos.z);
        if (!proj) return;
        const isFocused = cometFocus === comet.id;
        const tail = Math.max(26, 46 * proj.scale * (isFocused ? 1.6 : 1));
        const dirX = Math.cos(pos.theta);
        const dirY = Math.sin(pos.theta);
        const tx = proj.x - dirX * tail;
        const ty = proj.y - dirY * tail * Math.cos(0.4);

        const tailGrad = ctx.createLinearGradient(proj.x, proj.y, tx, ty);
        tailGrad.addColorStop(0, "rgba(190,225,255,0.8)");
        tailGrad.addColorStop(0.5, "rgba(140,190,255,0.28)");
        tailGrad.addColorStop(1, "rgba(120,170,255,0)");
        ctx.beginPath();
        ctx.moveTo(proj.x, proj.y);
        ctx.lineTo(tx + 7, ty + 4);
        ctx.lineTo(tx - 7, ty - 4);
        ctx.closePath();
        ctx.fillStyle = tailGrad;
        ctx.fill();

        const glow = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, isFocused ? 20 : 12);
        glow.addColorStop(0, "rgba(240,250,255,0.95)");
        glow.addColorStop(0.4, "rgba(170,215,255,0.45)");
        glow.addColorStop(1, "rgba(140,180,255,0)");
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, isFocused ? 20 : 12, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, isFocused ? 4.2 : 3.2, 0, Math.PI * 2);
        ctx.fillStyle = "#f4fbff";
        ctx.fill();

        if (isFocused) {
          ctx.beginPath();
          ctx.arc(proj.x, proj.y, 16, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(165,220,255,0.9)";
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.setLineDash([]);
          drawLabel(ctx, comet.name, proj.x, proj.y - 26, 11, "#dbeafe");
        }

        cometHits.push({ kind: "comet", comet, x: proj.x, y: proj.y });
      });

      layoutRef.current = [...hits, ...cometHits];
      animationRef.current = requestAnimationFrame(draw);
    },
    [isPlaying, speed, selectedPlanet, hoveredPlanet, useRealPositions, cometFocus, cameraMode]
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const items = layoutRef.current;
      for (const item of items) {
        if (item.kind !== "planet") continue;
        if (Math.hypot(x - item.x, y - item.y) < item.r) {
          setCometFocus(null);
          onSelectPlanet(selectedPlanet === item.planet ? null : item.planet);
          return;
        }
      }
      for (const item of items) {
        if (item.kind !== "comet") continue;
        if (Math.hypot(x - item.x, y - item.y) < 24) {
          setCometFocus((prev) => (prev === item.comet.id ? null : item.comet.id));
          onSelectPlanet(null);
          return;
        }
      }
      onSelectPlanet(null);
      setCometFocus(null);
    },
    [onSelectPlanet, selectedPlanet]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const items = layoutRef.current;

      let bestPlanet: PlanetData | null = null;
      let bestPlanetDist = Infinity;
      let bestComet: CometData | null = null;
      let bestCometDist = Infinity;

      for (const item of items) {
        const d = Math.hypot(x - item.x, y - item.y);
        if (item.kind === "planet") {
          const reach = hoveredPlanet === item.planet ? item.r * 1.6 : item.r;
          if (d < reach && d < bestPlanetDist) {
            bestPlanet = item.planet;
            bestPlanetDist = d;
          }
        } else if (d < 26 && d < bestCometDist) {
          bestComet = item.comet;
          bestCometDist = d;
        }
      }

      onHoverPlanet(bestPlanet);
      canvas.style.cursor = bestPlanet || bestComet ? "pointer" : "default";

      if (bestPlanet) {
        setTooltip({
          x,
          y,
          title: bestPlanet.nameRu,
          subtitle: `${bestPlanet.type} · ${bestPlanet.temperature}`,
          fact: bestPlanet.funFacts[0] ?? bestPlanet.description,
          color: bestPlanet.color,
        });
      } else if (bestComet) {
        setTooltip({
          x,
          y,
          title: bestComet.name,
          subtitle: bestComet.nameEn,
          fact: bestComet.facts[0]?.text ?? bestComet.description,
          color: "#9ec5ff",
        });
      } else {
        setTooltip(null);
      }
    },
    [hoveredPlanet, onHoverPlanet]
  );

  const handleCanvasMouseLeave = useCallback(() => {
    setTooltip(null);
    onHoverPlanet(null);
  }, [onHoverPlanet]);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0014);
    setZoomLevel((z) => Math.min(6, Math.max(0.45, z * factor)));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let pinchDist = 0;
    let pinchZoom = 1;
    const distance = (t: TouchList) =>
      Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchDist = distance(e.touches);
        pinchZoom = zoomRef.current;
        e.preventDefault();
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinchDist) return;
      e.preventDefault();
      const next = Math.min(6, Math.max(0.45, pinchZoom * (distance(e.touches) / pinchDist)));
      setZoomLevel(next);
    };
    const onTouchEnd = () => {
      pinchDist = 0;
    };

    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd);
    return () => {
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  useEffect(() => {
    const target = seekDate ?? currentDate;
    simDateRef.current = new Date(target);
    simDaysRef.current = seekDate ? (seekDate.getTime() - currentDate.getTime()) / 86400000 : 0;
    realPositionsRef.current = calculatePlanetPositions(target);
  }, [seekDate, currentDate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      sizeRef.current = { width: w, height: h };
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      generateStars(w, h);
    };

    resize();
    window.addEventListener("resize", resize);
    lastTimeRef.current = performance.now();
    animationRef.current = requestAnimationFrame(draw);

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(animationRef.current);
      } else {
        lastTimeRef.current = performance.now();
        cancelAnimationFrame(animationRef.current);
        animationRef.current = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, [draw, generateStars]);

  const resetView = () => {
    panRef.current = { x: 0, y: 0 };
    setZoomLevel(1);
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 touch-none"
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMouseMove}
        onMouseLeave={handleCanvasMouseLeave}
        onWheel={handleWheel}
      />

      {cameraMode === "window" && (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-3 rounded-[36px] border-[10px] border-slate-800/80 shadow-[inset_0_0_90px_rgba(0,0,0,0.9)] md:inset-6" />
          <div className="absolute inset-6 rounded-[30px] border border-white/10 md:inset-9" />
        </div>
      )}

      {cameraMode === "firstperson" && (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 shadow-[inset_0_0_160px_rgba(0,0,0,0.85)]" />
          <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-300/40" />
          <div className="absolute left-1/2 top-1/2 h-px w-10 -translate-x-1/2 -translate-y-1/2 bg-amber-300/40" />
          <div className="absolute left-1/2 top-1/2 h-10 w-px -translate-x-1/2 -translate-y-1/2 bg-amber-300/40" />
        </div>
      )}

      {tooltip && (
        <div
          className="pointer-events-none absolute z-30 w-56 rounded-xl border border-white/15 bg-[#0b0d20]/95 px-3 py-2 shadow-xl backdrop-blur"
          style={{
            left: Math.min(tooltip.x + 16, window.innerWidth - 240),
            top: Math.max(12, tooltip.y - 12),
          }}
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: tooltip.color }} />
            <p className="text-[13px] font-semibold text-white">{tooltip.title}</p>
          </div>
          <p className="mt-0.5 text-[10px] text-stone-400">{tooltip.subtitle}</p>
          <p className="mt-1.5 text-[11px] leading-4 text-stone-300">💡 {tooltip.fact}</p>
        </div>
      )}

      {cometFocus && (
        <CometCard cometId={cometFocus} onClose={() => setCometFocus(null)} />
      )}

      <div className="absolute bottom-24 left-4 z-20 flex flex-col gap-1 rounded-xl border border-white/10 bg-black/55 p-1.5 backdrop-blur">
        <p className="px-2 pt-1 text-[9px] uppercase tracking-wide text-stone-500">Вид</p>
        {(
          [
            { id: "top", label: "Сверху", icon: "⬒" },
            { id: "perspective", label: "Перспектива", icon: "◨" },
            { id: "window", label: "Из окна", icon: "🛰" },
            { id: "firstperson", label: "От себя", icon: "👁" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setCameraMode(m.id)}
            className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
              cameraMode === m.id ? "bg-amber-500/25 text-amber-100" : "text-stone-400 hover:bg-white/10"
            }`}
          >
            <span>{m.icon}</span>
            {m.label}
          </button>
        ))}
      </div>

      <div className="absolute bottom-24 right-4 z-20 flex flex-col gap-2">
        <button type="button" onClick={() => setZoomLevel((z) => Math.min(6, z * 1.3))} className="control-btn" aria-label="Приблизить" title="Приблизить">
          +
        </button>
        <button type="button" onClick={() => setZoomLevel((z) => Math.max(0.45, z / 1.3))} className="control-btn" aria-label="Отдалить" title="Отдалить">
          −
        </button>
        <button type="button" onClick={resetView} className="control-btn text-[10px]" aria-label="Сбросить вид" title="Сбросить вид">
          ×{zoomLevel.toFixed(1)}
        </button>
      </div>
    </>
  );
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.font = `600 ${size}px 'Segoe UI', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width;
  const padX = 5;
  const h = size + 6;
  ctx.beginPath();
  const rx = Math.round(x - w / 2 - padX);
  const ry = Math.round(y - h / 2);
  const rw = Math.round(w + padX * 2);
  const r = h / 2;
  ctx.moveTo(rx + r, ry);
  ctx.lineTo(rx + rw - r, ry);
  ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
  ctx.lineTo(rx + rw, ry + h - r);
  ctx.quadraticCurveTo(rx + rw, ry + h, rx + rw - r, ry + h);
  ctx.lineTo(rx + r, ry + h);
  ctx.quadraticCurveTo(rx, ry + h, rx, ry + h - r);
  ctx.lineTo(rx, ry + r);
  ctx.quadraticCurveTo(rx, ry, rx + r, ry);
  ctx.closePath();
  ctx.fillStyle = "rgba(6, 8, 20, 0.72)";
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textBaseline = "alphabetic";
}

function CometCard({ cometId, onClose }: { cometId: string; onClose: () => void }) {
  const comet = COMETS.find((c) => c.id === cometId);
  if (!comet) return null;
  return (
    <div className="absolute bottom-24 left-4 z-30 w-72 max-w-[85vw] rounded-xl border border-white/15 bg-[#0b0d20]/95 p-3 shadow-xl backdrop-blur md:left-52">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-white">☄️ {comet.name}</p>
          <p className="text-[10px] text-stone-500">{comet.nameEn}</p>
        </div>
        <button type="button" onClick={onClose} className="text-stone-400 hover:text-white" aria-label="Закрыть">
          ✕
        </button>
      </div>
      <p className="mt-1.5 text-[11px] leading-5 text-stone-300">{comet.description}</p>
      <ul className="mt-2 space-y-1">
        {comet.facts.slice(0, 3).map((f, i) => (
          <li key={i} className="flex gap-2 text-[10px] leading-4 text-stone-400">
            <span>{f.icon}</span>
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
