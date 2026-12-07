import { VANYA_FACTS } from "./vanya";
import { MAZE_LOCATIONS } from "./mazeStory";

export type MiniGameKind = "roadHome" | "maze" | "quiz" | "dodge";

export interface LevelConfig {
  index: number;
  kind: MiniGameKind;
  title: string;
  planet: string;
  /** Цель уровня: сколько собрать / вопросов / секунд продержаться. */
  goal: number;
  /** Скорость/сложность от 1 до 20. */
  difficulty: number;
  factSeed: number;
  /** Порядковый номер внутри своей игры: 1..20. */
  step: number;
}

const KINDS: MiniGameKind[] = ["roadHome", "maze", "quiz", "dodge"];

const PLANET_ORDER = [
  "sun",
  "mercury",
  "venus",
  "earth",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "galaxy",
];

const KIND_TITLES: Record<MiniGameKind, string> = {
  roadHome: "Дорога домой",
  maze: "Лабиринт станции",
  quiz: "Космическая викторина",
  dodge: "Метеорный поток",
};

const CYCLE = 20;

export const LEVELS_TOTAL = 60;

export function buildLevels(): LevelConfig[] {
  const levels: LevelConfig[] = [];
  for (let k = 0; k < KINDS.length; k++) {
    for (let i = 0; i < CYCLE; i++) {
      const kind = KINDS[k % KINDS.length];
      const difficulty = 1 + (i / (CYCLE - 1)) * 4;
      const planet = PLANET_ORDER[(k * 7 + i) % PLANET_ORDER.length];
      const goal =
        kind === "roadHome" ? 6 + i * 2
        : kind === "quiz" ? 3 + Math.floor(i / 3)
        : kind === "maze" ? 1
        : 15 + i * 2;
      levels.push({
        index: levels.length + 1,
        step: i + 1,
        kind,
        title:
          kind === "maze"
            ? `Дорога через станции · ${MAZE_LOCATIONS[Math.min(MAZE_LOCATIONS.length - 1, i)].name}`
            : `${KIND_TITLES[kind]} · ${planet}`,
        planet,
        goal,
        difficulty,
        factSeed: (k * 13 + i) % 4,
      });
    }
  }
  return levels;
}

export const LEVELS = buildLevels();

export const GAMES: { kind: MiniGameKind; name: string; icon: string; about: string; controls: string }[] = [
  {
    kind: "roadHome",
    name: "Дорога домой",
    icon: "🚀",
    about:
      "Ваня летит к Земле сквозь астероидный пояс, а вокруг кружат инопланетные тарелки. Сбивай всё, что летит навстречу, и продержись до дома.",
    controls: "Стрелки / A D — manoeuvр, Space — выстрел, мышь — целиться и стрелять",
  },
  {
    kind: "maze",
    name: "Лабиринт станции",
    icon: "🚪",
    about: "Проведи Ваню по коридорам станции до выхода, не застряв в тупике.",
    controls: "Стрелки / WASD — ходьба",
  },
  {
    kind: "quiz",
    name: "Космическая викторина",
    icon: "❓",
    about: "Ваня задаёт вопросы о планетах. Ответь правильно, чтобы дойти до конца.",
    controls: "Мышь — выбор ответа, 1-3 — клавиши",
  },
  {
    kind: "dodge",
    name: "Метеорный поток",
    icon: "☄️",
    about: "Отбивай мяч платформой и разбей весь метеорный поток. За плитку — очки.",
    controls: "Мышь или стрелки / A D — двигать платформу",
  },
];

export function factForPlanet(planet: string, seed: number): string {
  const list = VANYA_FACTS[planet] ?? VANYA_FACTS.galaxy;
  return list[Math.abs(seed) % list.length];
}
