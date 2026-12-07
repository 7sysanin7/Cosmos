/**
 * Прогресс, звания и награды «Космоскопа».
 * Одна точка правды для кабины, игровой палубы и экрана наград.
 */

import { LEVELS_TOTAL } from "./miniGameLevels";

export interface ProgressState {
  /** Уровень → число звёзд (1..3). */
  levels: Record<number, number>;
  /** Планеты, у которых открывали карточку. */
  planets: string[];
  /** Сколько научных фактов прочитано. */
  facts: number;
  /** Пройденные квест-станции. */
  quest: number;
  /** Просмотренные созвездия. */
  constellations: number;
}

export const EMPTY_PROGRESS: ProgressState = {
  levels: {},
  planets: [],
  facts: 0,
  quest: 0,
  constellations: 0,
};

export interface Rank {
  id: string;
  name: string;
  icon: string;
  /** Минимум очков для звания. */
  minXp: number;
}

export const RANKS: Rank[] = [
  { id: "dreamer", name: "Мечтатель", icon: "💭", minXp: 0 },
  { id: "curious", name: "Любознательный", icon: "🔍", minXp: 12 },
  { id: "explorer", name: "Исследователь", icon: "🧭", minXp: 30 },
  { id: "cabinboy", name: "Юнга", icon: "⚓", minXp: 55 },
  { id: "navigator", name: "Штурман", icon: "🧮", minXp: 85 },
  { id: "astronomer", name: "Астроном", icon: "🔭", minXp: 120 },
  { id: "astronaut", name: "Настоящий астронавт", icon: "🧑‍🚀", minXp: 170 },
];

/** Высшее звание, когда пройдено буквально всё. */
export const MASTER_RANK: Rank = {
  id: "master",
  name: "Знаток космоса",
  icon: "🏆",
  minXp: 9999,
};

export interface Achievement {
  id: string;
  name: string;
  icon: string;
  about: string;
  /** Сколько наградных очков даёт. */
  xp: number;
  check: (p: ProgressState) => boolean;
}

const levelsDone = (p: ProgressState) => Object.keys(p.levels).length;
const stars = (p: ProgressState) =>
  Object.values(p.levels).reduce((s, v) => s + v, 0);

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-planet",
    name: "Первый взгляд",
    icon: "🪐",
    about: "Открыть карточку любой планеты",
    xp: 5,
    check: (p) => p.planets.length >= 1,
  },
  {
    id: "five-planets",
    name: "Пять миров",
    icon: "🌍",
    about: "Открыть карточки пяти планет",
    xp: 10,
    check: (p) => p.planets.length >= 5,
  },
  {
    id: "all-planets",
    name: "Вся Солнечная система",
    icon: "☀️",
    about: "Побывать в карточке каждой планеты",
    xp: 25,
    check: (p) => p.planets.length >= 8,
  },
  {
    id: "first-fact",
    name: "Первый факт",
    icon: "💡",
    about: "Прочитать первый научный факт",
    xp: 3,
    check: (p) => p.facts >= 1,
  },
  {
    id: "ten-facts",
    name: "Копилка знаний",
    icon: "📚",
    about: "Прочитать 10 научных фактов",
    xp: 12,
    check: (p) => p.facts >= 10,
  },
  {
    id: "first-level",
    name: "Первый уровень",
    icon: "🚀",
    about: "Пройти любой уровень мини-игр",
    xp: 5,
    check: (p) => levelsDone(p) >= 1,
  },
  {
    id: "ten-levels",
    name: "Десять рейсов",
    icon: "🛰️",
    about: "Пройти 10 уровней",
    xp: 15,
    check: (p) => levelsDone(p) >= 10,
  },
  {
    id: "all-levels",
    name: "Все уровни",
    icon: "🏅",
    about: "Пройти все уровни всех мини-игр",
    xp: 40,
    check: (p) => levelsDone(p) >= LEVELS_TOTAL,
  },
  {
    id: "three-stars",
    name: "Три звезды",
    icon: "⭐",
    about: "Пройти уровень на три звезды",
    xp: 6,
    check: (p) => Object.values(p.levels).some((v) => v >= 3),
  },
  {
    id: "quest",
    name: "Квест пройден",
    icon: "🎮",
    about: "Пройти все станции космического квеста",
    xp: 20,
    check: (p) => p.quest >= 11,
  },
  {
    id: "sky",
    name: "Звёздный атлас",
    icon: "✨",
    about: "Посмотреть 10 созвездий на карте неба",
    xp: 10,
    check: (p) => p.constellations >= 10,
  },
];

export function totalXp(p: ProgressState): number {
  const base = ACHIEVEMENTS.reduce((sum, a) => sum + (a.check(p) ? a.xp : 0), 0);
  return base + levelsDone(p) * 2 + p.planets.length * 2 + p.facts;
}

export function isEverythingDone(p: ProgressState): boolean {
  return (
    levelsDone(p) >= 60 &&
    p.planets.length >= 8 &&
    p.facts >= 20 &&
    p.quest >= 11
  );
}

export function currentRank(p: ProgressState): Rank {
  if (isEverythingDone(p)) return MASTER_RANK;
  const xp = totalXp(p);
  let rank = RANKS[0];
  for (const r of RANKS) if (xp >= r.minXp) rank = r;
  return rank;
}

export function nextRank(p: ProgressState): Rank | null {
  if (isEverythingDone(p)) return null;
  const xp = totalXp(p);
  return RANKS.find((r) => r.minXp > xp) ?? null;
}

export function rankProgress(p: ProgressState): { xp: number; next: Rank | null; percent: number } {
  const xp = totalXp(p);
  const next = nextRank(p);
  if (!next) return { xp, next: null, percent: 100 };
  const prev = currentRank(p);
  const span = next.minXp - prev.minXp;
  const done = xp - prev.minXp;
  return { xp, next, percent: Math.max(0, Math.min(100, Math.round((done / Math.max(1, span)) * 100))) };
}

export function starsTotal(p: ProgressState): number {
  return stars(p);
}

const KEY = "kosmoskop-progress";

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      levels: parsed.levels ?? {},
      planets: Array.isArray(parsed.planets) ? parsed.planets : [],
      facts: Number(parsed.facts ?? 0),
      quest: Number(parsed.quest ?? 0),
      constellations: Number(parsed.constellations ?? 0),
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveProgress(p: ProgressState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* приватный режим — просто не сохраняем */
  }
}
