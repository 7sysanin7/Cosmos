import { PLANETS, PlanetData } from "../data/planets";
import { calculatePlanetPositions } from "../utils/planetPositions";

export const TEXTURE_FILES: Record<string, string> = {
  Mercury: "mercury",
  Venus: "venus",
  Earth: "earth",
  Mars: "mars",
  Jupiter: "jupiter",
  Saturn: "saturn",
  Uranus: "uranus",
  Neptune: "neptune",
  Sun: "sun",
};

/** Видимая орбитальная скорость: 1 секунда = N "дней" перемотки для наглядности. */
export const ORBIT_DAYS_PER_SECOND = 8;

export function textureUrl(name: string): string {
  const file = TEXTURE_FILES[name];
  return `${import.meta.env.BASE_URL}textures/${file ?? "earth"}.png`;
}

/** Радиус планеты в сцене: реальный размер сжатый по корню, чтобы Меркурий был виден. */
export function sceneRadius(planet: PlanetData): number {
  return Math.max(0.32, Math.pow(planet.radius / 6371, 0.42) * 0.9);
}

/** Радиус орбиты в сцене: сжатая логарифмическая шкала, чтобы всё влезло в кадр. */
export function orbitRadius(planet: PlanetData, index: number): number {
  const au = planet.distanceFromSun / 149.6;
  return 7 + Math.pow(au, 0.55) * 4.6 + index * 0.35;
}

export function sunAngleFor(planetName: string, date: Date): number {
  const pos = calculatePlanetPositions(date).find((p) => p.name === planetName);
  return pos ? pos.angle : 0;
}

export const PLANET_NAMES = PLANETS.map((p) => p.name);
