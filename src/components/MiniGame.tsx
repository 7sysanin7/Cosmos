import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Vanya from "./Vanya";
import { LevelConfig, factForPlanet } from "../data/miniGameLevels";
import { playSfx, unlockAudio } from "../audio/sound";
import {
  MAZE_LOCATIONS,
  buildMaze,
  mazeSizeFor,
  type MazeData,
} from "../data/mazeStory";

interface LabState {
  data: MazeData;
  cell: number;
  ox: number;
  oy: number;
  px: number;
  py: number;
}

interface BreakoutBrick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
  alive: boolean;
  bonus: boolean;
}

interface BreakoutState {
  paddleX: number;
  paddleW: number;
  basePaddleW: number;
  ballX: number;
  ballY: number;
  ballVX: number;
  ballVY: number;
  ballR: number;
  bricks: BreakoutBrick[];
  score: number;
  lives: number;
  maxLives: number;
  partsLeft: number;
  wideTimer: number;
}

interface Props {
  level: LevelConfig;
  onExit: () => void;
  onComplete: (level: LevelConfig, stars: number) => void;
}

const W = 720;
const H = 440;

/** Цвета плиток метеорного потока — в палитре атласа. */
const BRICK_COLORS = ["#e8a33d", "#c89b6c", "#7fb3d5", "#e78fb3", "#8fd6b4", "#b39ddb"];

/** Поле арканоида: сверху плотный поток метеоритов, снизу — платформа. */
function buildBreakout(difficulty: number): BreakoutState {
  const cols = 9;
  const marginX = 46;
  const gap = 8;
  const brickW = (W - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 24;
  const top = 62;
  const rows = Math.min(6, 3 + Math.floor(difficulty / 2));

  const bricks: BreakoutBrick[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const hp = r < Math.floor(rows / 3) ? 2 : 1;
      bricks.push({
        x: marginX + c * (brickW + gap),
        y: top + r * (brickH + gap),
        w: brickW,
        h: brickH,
        hp,
        maxHp: hp,
        color: BRICK_COLORS[(r + c) % BRICK_COLORS.length],
        alive: true,
        bonus: hp === 1 && (r + c * 2) % 7 === 0,
      });
    }
  }

  const basePaddleW = 116;
  const maxLives = difficulty > 12 ? 2 : 3;

  return {
    paddleX: W / 2,
    paddleW: basePaddleW,
    basePaddleW,
    ballX: W / 2,
    ballY: H - 120,
    ballVX: 155 * (Math.random() > 0.5 ? 1 : -1),
    ballVY: -(205 + Math.min(120, difficulty * 9)),
    ballR: 9,
    bricks,
    score: 0,
    lives: maxLives,
    maxLives,
    partsLeft: bricks.length,
    wideTimer: 0,
  };
}

const quizBank: { q: string; options: string[]; answer: number }[] = [
  { q: "Какая планета ближе всех к Солнцу?", options: ["Венера", "Меркурий", "Марс"], answer: 1 },
  { q: "Сколько времени свет идёт от Солнца до Земли?", options: ["8 минут 20 секунд", "1 час", "24 часа"], answer: 0 },
  { q: "На какой планете самые сильные ветры?", options: ["Юпитер", "Марс", "Нептун"], answer: 2 },
  { q: "Как называется самый большой вулкан Солнечной системы?", options: ["Олимп", "Эверест", "Кракатау"], answer: 0 },
  { q: "Из чего состоят кольца Сатурна?", options: ["Из газа", "Изо льда и камней", "Из пыли и воды"], answer: 1 },
  { q: "Какая планета вращается «лёжа на боку»?", options: ["Уран", "Венера", "Сатурн"], answer: 0 },
  { q: "Что такое Большое красное пятно?", options: ["Кратер", "Шторм", "Озеро"], answer: 1 },
  { q: "Сколько планет в Солнечной системе?", options: ["7", "8", "9"], answer: 1 },
  { q: "Какая планета — самая горячая?", options: ["Меркурий", "Венера", "Марс"], answer: 1 },
  { q: "Где находится Солнечная система?", options: ["В Млечном Пути", "В Андромеде", "В Сириусе"], answer: 0 },
  { q: "Кто первым вышел в открытый космос?", options: ["Юрий Гагарин", "Алексей Леонов", "Нил Армстронг"], answer: 1 },
  { q: "Сколько суток на Земле длится год?", options: ["365", "30", "100"], answer: 0 },
];


function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawVanya(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, flip: boolean, frame: number) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(scale, scale);
  const bob = [0, -1, 0, 1][frame % 4];

  /* контактная тень */
  const shadow = ctx.createRadialGradient(0, 27, 1, 0, 27, 15);
  shadow.addColorStop(0, "rgba(0,0,0,0.45)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.ellipse(0, 27, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  /* материал скафандра */
  const suit = ctx.createLinearGradient(-12, -20, 12, 14);
  suit.addColorStop(0, "#ffffff");
  suit.addColorStop(0.45, "#eef2f6");
  suit.addColorStop(1, "#b9c6d3");

  const shade = ctx.createLinearGradient(-12, 0, 12, 0);
  shade.addColorStop(0, "rgba(255,255,255,0)");
  shade.addColorStop(0.72, "rgba(125,143,163,0.32)");
  shade.addColorStop(1, "rgba(74,91,109,0.5)");

  const glove = ctx.createLinearGradient(-6, 0, 6, 10);
  glove.addColorStop(0, "#ff9a52");
  glove.addColorStop(0.55, "#e07a2f");
  glove.addColorStop(1, "#a4501a");

  /* ранец */
  ctx.fillStyle = "#c8d3dd";
  ctx.strokeStyle = "#6b7d90";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-13, -17, 26, 24, 5);
  ctx.fill();
  ctx.stroke();

  /* торс */
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(-8, -20);
  ctx.quadraticCurveTo(0, -23, 8, -20);
  ctx.lineTo(10, -2);
  ctx.quadraticCurveTo(0, 4, -10, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#8496a8";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(-12, -24, 24, 30);
  ctx.restore();

  /* грудная панель */
  ctx.fillStyle = "#3d5470";
  ctx.strokeStyle = "#26374a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-5.5, -9, 11, 8, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#6fd3ff";
  ctx.fillRect(-4, -7.5, 8, 3.4);
  ctx.fillStyle = "#7ef0b0";
  ctx.beginPath();
  ctx.arc(-3, -2.2, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(0, -2.2, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8fa3";
  ctx.beginPath();
  ctx.arc(3, -2.2, 1, 0, Math.PI * 2);
  ctx.fill();

  /* ноги и ботинки */
  const legGrad = ctx.createLinearGradient(0, 2, 0, 14);
  legGrad.addColorStop(0, "#eef2f6");
  legGrad.addColorStop(1, "#c3cfda");
  ctx.fillStyle = legGrad;
  ctx.strokeStyle = "#8496a8";
  ctx.beginPath();
  ctx.roundRect(-6, 3, 4.6, 10, 2);
  ctx.roundRect(1.4, 3, 4.6, 10, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = glove;
  ctx.strokeStyle = "#7d3d12";
  ctx.beginPath();
  ctx.roundRect(-6.6, 12, 6, 3.5, 1.6);
  ctx.roundRect(0.6, 12, 6, 3.5, 1.6);
  ctx.fill();
  ctx.stroke();

  /* руки */
  ctx.fillStyle = legGrad;
  ctx.strokeStyle = "#8496a8";
  ctx.beginPath();
  ctx.roundRect(-13.5, -17, 4.2, 11, 2);
  ctx.roundRect(9.3, -17, 4.2, 11, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = glove;
  ctx.strokeStyle = "#7d3d12";
  ctx.beginPath();
  ctx.arc(-11.4, -4, 3, 0, Math.PI * 2);
  ctx.arc(11.4, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  /* воротник шлема */
  ctx.fillStyle = "#c3cfda";
  ctx.strokeStyle = "#7d8fa3";
  ctx.beginPath();
  ctx.ellipse(0, -20, 8.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  /* шлем: купол с объёмом */
  const shell = ctx.createLinearGradient(-12, -36, 12, -14);
  shell.addColorStop(0, "#ffffff");
  shell.addColorStop(0.55, "#e3eaf1");
  shell.addColorStop(1, "#a9b8c7");
  ctx.fillStyle = shell;
  ctx.strokeStyle = "#7d8fa3";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -27, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  /* стекло */
  const visor = ctx.createRadialGradient(-2.5, -30, 1, 0, -27, 11);
  visor.addColorStop(0, "rgba(217,242,255,0.95)");
  visor.addColorStop(0.45, "rgba(142,199,232,0.78)");
  visor.addColorStop(1, "rgba(58,108,143,0.9)");
  ctx.fillStyle = visor;
  ctx.beginPath();
  ctx.arc(0, -27, 10, 0, Math.PI * 2);
  ctx.fill();

  /* лицо за стеклом */
  const skin = ctx.createLinearGradient(-5, -32, 5, -22);
  skin.addColorStop(0, "#ffe0c4");
  skin.addColorStop(1, "#d99e73");
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -26.5, 6.4, 5.9, 0, 0, Math.PI * 2);
  ctx.fill();
  /* волосы */
  ctx.fillStyle = "#5a3a24";
  ctx.beginPath();
  ctx.ellipse(0, -31, 6.4, 2.6, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  /* глаза с бликом */
  ctx.fillStyle = "#2b3a4a";
  ctx.beginPath();
  ctx.arc(-2.6, -27, 1.35, 0, Math.PI * 2);
  ctx.arc(2.6, -27, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(-2.2, -27.5, 0.5, 0, Math.PI * 2);
  ctx.arc(3, -27.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  /* нос и румянец */
  ctx.strokeStyle = "#d99e73";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(0, -24.6);
  ctx.quadraticCurveTo(0.9, -23.8, 0, -23.2);
  ctx.stroke();
  ctx.fillStyle = "rgba(240,138,122,0.32)";
  ctx.beginPath();
  ctx.ellipse(-4, -24, 1.5, 1, 0, 0, Math.PI * 2);
  ctx.ellipse(4, -24, 1.5, 1, 0, 0, Math.PI * 2);
  ctx.fill();
  /* улыбка */
  ctx.strokeStyle = "#8a4a3a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, -23.4, 2, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();

  /* блик на стекле */
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, -27, 8.4, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(5.4, -33, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export default function MiniGame({ level, onExit, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"ready" | "play" | "win" | "lose">("ready");
  const [score, setScore] = useState(0);
  const keys = useRef<Record<string, boolean>>({});
  const gameRef = useRef<any>({});
  const [quizStep, setQuizStep] = useState(0);
  const [quizRight, setQuizRight] = useState(0);

  /* Сюжет лабиринта: каждый уровень — своя локация, факт открывается на выходе. */
  const scenario = useMemo(
    () =>
      level.kind === "maze"
        ? MAZE_LOCATIONS[Math.min(MAZE_LOCATIONS.length - 1, Math.max(0, level.step - 1))]
        : null,
    [level]
  );
  const levelTitle = scenario ? `Дорога через станции · ${scenario.name}` : level.title;
  const factText = scenario ? scenario.fact : factForPlanet(level.planet, level.factSeed);

  const quizList = useMemo(() => {
    const list: typeof quizBank = [];
    for (let i = 0; i < level.goal; i++) {
      list.push(quizBank[(level.index * 3 + i) % quizBank.length]);
    }
    return list;
  }, [level]);

  const reset = useCallback(() => {
    gameRef.current = {
      vx: W / 2,
      vy: H - 60,
      stars: [] as { x: number; y: number; got: boolean }[],
      goal: level.goal,
      t: 0,
      meteors: [] as { x: number; y: number; vx: number; vy: number; r: number }[],
      maze: [] as { x: number; y: number; w: number; h: number }[],
      lab: null as LabState | null,
      collected: 0,
      targets: [] as any[],
      bullets: [] as any[],
      booms: [] as any[],
      destroyed: 0,
      fire: 0,
      spawn: 0,
      mouseFire: false,
      mouseX: W / 2,
      breakout: level.kind === "dodge" ? buildBreakout(level.difficulty) : null,
    };
    if (level.kind === "dodge") {
      const bk = gameRef.current.breakout as BreakoutState;
      setScore(bk.score);
    }
    setScore(0);
    setQuizStep(0);
    setQuizRight(0);
  }, [level]);

  useEffect(() => {
    reset();
  }, [reset]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (state === "play" && level.kind === "quiz") {
        const n = parseInt(e.key, 10);
        if (n >= 1 && n <= 3) answer(quizList[quizStep], n - 1);
      }
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  });

  const answer = useCallback(
    (q: { answer: number } | undefined, idx: number) => {
      if (!q) return;
      const ok = q.answer === idx;
      const next = quizStep + 1;
      if (ok) setQuizRight((r) => r + 1);
      setQuizStep(next);
      setScore(next);
      if (next >= quizList.length) {
        complete(ok ? 3 : 1);
      }
    },
    [quizStep, quizList]
  );

  const complete = useCallback(
    (stars: number) => {
      setState("win");
      playSfx("win");
      onComplete(level, stars);
    },
    [level, onComplete]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();

    const initMaze = () => {
      const g = gameRef.current;
      const size = mazeSizeFor(level.difficulty);
      const data = buildMaze(size.cols, size.rows, level.step * 7919 + 13);
      const pad = 16;
      const cell = Math.min((W - pad * 2) / size.cols, (H - 60 - pad * 2) / size.rows);
      const ox = (W - cell * size.cols) / 2;
      const oy = 48 + (H - 60 - cell * size.rows) / 2;
      g.lab = {
        data,
        cell,
        ox,
        oy,
        px: ox + cell / 2,
        py: oy + cell / 2,
      };
    };

    const labKey = `${level.index}-${level.step}`;
    if (level.kind === "maze") {
      const g = gameRef.current;
      const cur = g.lab as LabState | null;
      if (!cur || (g as any).labKey !== labKey) {
        initMaze();
        (g as any).labKey = labKey;
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;

      if (state === "play") {
        g.t += dt;
        const sp = 170 + level.difficulty * 22;
        if (level.kind !== "quiz") {
          let dx = 0;
          let dy = 0;
          if (keys.current["arrowleft"] || keys.current["a"] || keys.current["ф"]) dx -= 1;
          if (keys.current["arrowright"] || keys.current["d"] || keys.current["в"]) dx += 1;
          if (keys.current["arrowup"] || keys.current["w"] || keys.current["ц"]) dy -= 1;
          if (keys.current["arrowdown"] || keys.current["s"] || keys.current["ы"]) dy += 1;
          if (dx || dy) {
            const len = Math.hypot(dx, dy);
            dx = (dx / len) * sp * dt;
            dy = (dy / len) * sp * dt;
            g.flip = dx < 0;
          }
          const nx = Math.max(32, Math.min(W - 32, g.vx + dx));
          const ny = Math.max(62, Math.min(H - 32, g.vy + dy));

          if (level.kind === "maze") {
            const lab = g.lab as LabState;
            if (!lab) return;
            const cell = lab.cell;
            const ox = lab.ox;
            const oy = lab.oy;
            const rad = 9;
            // Движение по осям раздельно, чтобы не застревать в углах
            const tryAxis = (axis: "x" | "y", delta: number) => {
              if (!delta) return;
              const nx = axis === "x" ? lab.px + delta : lab.px;
              const ny = axis === "y" ? lab.py + delta : lab.py;
              // клетка под новой позицией с учётом радиуса
              const cx = Math.floor((nx - ox) / cell);
              const cy = Math.floor((ny - oy) / cell);
              if (cx < 0 || cy < 0 || cx >= lab.data.cols || cy >= lab.data.rows) return;
              const w = lab.data.walls[cy][cx];
              const localX = nx - ox - cx * cell;
              const localY = ny - oy - cy * cell;
              if ((w & 8) && localX < rad) return;
              if ((w & 2) && localX > cell - rad) return;
              if ((w & 1) && localY < rad) return;
              if ((w & 4) && localY > cell - rad) return;
              if (axis === "x") lab.px = nx;
              else lab.py = ny;
            };
            tryAxis("x", dx);
            tryAxis("y", dy);
          } else {
            g.vx = nx;
            g.vy = ny;
          }
        }

        /* Проверка шлюза — каждый кадр, независимо от нажатых клавиш. */
        if (level.kind === "maze") {
          const lab = g.lab as LabState | null;
          if (lab) {
            const cell = lab.cell;
            const ex = lab.ox + lab.data.exit.x * cell + cell / 2;
            const ey = lab.oy + lab.data.exit.y * cell + cell / 2;
            if (Math.hypot(lab.px - ex, lab.py - ey) < cell * 0.75) {
              complete(3);
            }
          }
        }

        if (level.kind === "roadHome") {
          /* Дорога домой: корабль снизу, цели летят сверху навстречу. */
          g.spawn = (g.spawn ?? 0) + dt;
          const interval = Math.max(0.42, 1.15 - level.difficulty * 0.13);
          if (g.spawn > interval) {
            g.spawn = 0;
            const isSaucer = Math.random() < 0.32;
            const speed = (isSaucer ? 55 : 85) + level.difficulty * (isSaucer ? 12 : 16);
            g.targets.push({
              x: 50 + Math.random() * (W - 100),
              y: -30,
              vx: (Math.random() - 0.5) * 40,
              vy: speed,
              r: isSaucer ? 20 : 13 + Math.random() * 9,
              kind: isSaucer ? "saucer" : "asteroid",
              hp: isSaucer ? 2 : 1,
              wobble: Math.random() * Math.PI * 2,
            });
          }

          for (const t of g.targets) {
            t.wobble += dt * 2;
            t.x += (t.vx + (t.kind === "saucer" ? Math.sin(t.wobble) * 70 : 0)) * dt;
            t.y += t.vy * dt;
            if (t.y > H - 20 && t.y < H + 40) {
              setState("lose");
            }
          }

          /* Пули */
          g.fire = (g.fire ?? 0) + dt;
          const wantFire = keys.current[" "] || g.mouseFire;
          if (wantFire && g.fire > 0.17) {
            g.fire = 0;
            g.bullets.push({ x: g.vx, y: H - 46, vy: -520 });
          }
          for (const b of g.bullets) b.y += b.vy * dt;

          /* Попадания */
          for (const b of g.bullets) {
            for (const t of g.targets) {
              if (t.hp <= 0) continue;
              if (Math.hypot(b.x - t.x, b.y - t.y) < t.r + 3) {
                t.hp -= 1;
                b.y = -100;
                if (t.hp <= 0) {
                  g.destroyed += 1;
                  setScore(g.destroyed);
                  g.booms.push({ x: t.x, y: t.y, t: 0, kind: t.kind });
                  if (g.destroyed >= level.goal) complete(3);
                }
              }
            }
          }

          for (const boom of g.booms) boom.t += dt;
          g.booms = g.booms.filter((b: any) => b.t < 0.45);
          g.bullets = g.bullets.filter((b: any) => b.y > -20);
          g.targets = g.targets.filter(
            (t: any) => t.hp > 0 && t.y < H + 60 && t.x > -60 && t.x < W + 60
          );
        }

        if (level.kind === "dodge" && g.breakout) {
          const bk = g.breakout as BreakoutState;
          /* клавиши двигают платформу; мышь имеет приоритет, пока её ведут */
          const left = keys.current["arrowleft"] || keys.current["a"] || keys.current["ф"];
          const right = keys.current["arrowright"] || keys.current["d"] || keys.current["в"];
          if (left || right) {
            const step = 520 * dt;
            bk.paddleX += (right ? step : 0) - (left ? step : 0);
            g.mouseX = bk.paddleX;
          }
        }

        if (level.kind === "dodge") {
          const bk = g.breakout!;
          /* платформа следует за мышью/клавишами */
          const targetX = g.mouseX ?? bk.paddleX;
          bk.paddleX += (targetX - bk.paddleX) * Math.min(1, dt * 12);
          bk.paddleX = Math.max(bk.paddleW / 2, Math.min(W - bk.paddleW / 2, bk.paddleX));

          /* мяч */
          bk.ballX += bk.ballVX * dt;
          bk.ballY += bk.ballVY * dt;

          if (bk.ballX - bk.ballR < 0 || bk.ballX + bk.ballR > W) {
            bk.ballVX *= -1;
            bk.ballX = Math.max(bk.ballR, Math.min(W - bk.ballR, bk.ballX));
            playSfx("bounce");
          }
          if (bk.ballY - bk.ballR < 34) {
            bk.ballVY = Math.abs(bk.ballVY);
            bk.ballY = 34 + bk.ballR;
            playSfx("bounce");
          }

          /* отбивание платформой */
          const paddleTop = H - 34;
          if (
            bk.ballVY > 0 &&
            bk.ballY + bk.ballR >= paddleTop &&
            bk.ballY - bk.ballR <= paddleTop + 18 &&
            Math.abs(bk.ballX - bk.paddleX) <= bk.paddleW / 2 + bk.ballR
          ) {
            const hit = (bk.ballX - bk.paddleX) / (bk.paddleW / 2);
            const speed = Math.hypot(bk.ballVX, bk.ballVY);
            const angle = hit * 1.05;
            bk.ballVX = Math.sin(angle) * speed;
            bk.ballVY = -Math.abs(Math.cos(angle) * speed);
            bk.ballY = paddleTop - bk.ballR;
            playSfx("bounce");
          }

          /* потеря мяча */
          if (bk.ballY - bk.ballR > H) {
            bk.lives -= 1;
            playSfx("lose");
            if (bk.lives <= 0) {
              setState("lose");
            } else {
              bk.ballX = W / 2;
              bk.ballY = H - 120;
              bk.ballVX = 150 * (Math.random() > 0.5 ? 1 : -1);
              bk.ballVY = -210;
              bk.paddleW = bk.basePaddleW;
            }
          }

          /* столкновение с блоками метеоров */
          for (const b of bk.bricks) {
            if (!b.alive) continue;
            const nearX = Math.max(b.x, Math.min(bk.ballX, b.x + b.w));
            const nearY = Math.max(b.y, Math.min(bk.ballY, b.y + b.h));
            const dist = Math.hypot(bk.ballX - nearX, bk.ballY - nearY);
            if (dist > bk.ballR) continue;

            const overlapX = bk.ballR - Math.abs(bk.ballX - (b.x + b.w / 2)) + b.w / 2;
            const overlapY = bk.ballR - Math.abs(bk.ballY - (b.y + b.h / 2)) + b.h / 2;
            if (overlapX / b.w < overlapY / b.h) bk.ballVX *= -1;
            else bk.ballVY *= -1;

            b.hp -= 1;
            if (b.hp <= 0) {
              b.alive = false;
              bk.partsLeft = bk.bricks.filter((x: BreakoutBrick) => x.alive).length;
              bk.score += 10;
              setScore(bk.score);
              playSfx("explode");
              /* бонус: платформа расширяется на время */
              if (b.bonus) {
                bk.paddleW = Math.min(bk.basePaddleW * 1.7, W * 0.45);
                bk.wideTimer = 4.5;
              }
            } else {
              playSfx("coin");
            }
            break;
          }

          /* возвращаем платформу к обычному размеру */
          if (bk.wideTimer > 0) {
            bk.wideTimer -= dt;
            if (bk.wideTimer <= 0) bk.paddleW = bk.basePaddleW;
          }

          if (bk.partsLeft <= 0) {
            const ratio = (bk.lives - 1) / Math.max(1, bk.maxLives - 1);
            complete(ratio > 0.6 ? 3 : ratio > 0.2 ? 2 : 1);
          }
        }

        /* Победа в лабиринте проверяется по достижению шлюза,
           когда персонаж реально стоит в клетке выхода. */
      }

      /* отрисовка */
      ctx.clearRect(0, 0, W, H);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#16202b");
      bg.addColorStop(1, "#0c131a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "rgba(242,237,227,0.5)";
      for (let i = 0; i < 70; i++) {
        const sx = ((i * 137.5) % W);
        const sy = ((i * 89.7) % H);
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }

      if (level.kind === "maze" && g.lab) {
        const lab = g.lab as LabState;
        const loc = MAZE_LOCATIONS[Math.min(MAZE_LOCATIONS.length - 1, Math.max(0, level.step - 1))];
        const { data, cell, ox, oy } = lab;

        // Пол локации: рельеф с орбитальными знаками
        ctx.fillStyle = loc.floor;
        ctx.fillRect(ox, oy, cell * data.cols, cell * data.rows);

        // Текстура рельефа: кратеры у планет, панели у станций, камни в поясе
        const seedRand = (n: number) => {
          const x = Math.sin(n * 12.9898 + level.step * 78.233) * 43758.5453;
          return x - Math.floor(x);
        };
        const areaW = cell * data.cols;
        const areaH = cell * data.rows;
        if (loc.kind === "planet" || loc.kind === "moon") {
          for (let i = 0; i < 26; i++) {
            const cx = ox + seedRand(i * 3) * areaW;
            const cy = oy + seedRand(i * 3 + 1) * areaH;
            const rr = 6 + seedRand(i * 3 + 2) * 16;
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.strokeStyle = loc.wall + "55";
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = loc.wall + "18";
            ctx.fill();
          }
        } else if (loc.kind === "station") {
          ctx.strokeStyle = loc.wall + "44";
          ctx.lineWidth = 1;
          for (let x = ox; x < ox + areaW; x += 26) {
            ctx.beginPath();
            ctx.moveTo(x, oy);
            ctx.lineTo(x, oy + areaH);
            ctx.stroke();
          }
          for (let y = oy; y < oy + areaH; y += 26) {
            ctx.beginPath();
            ctx.moveTo(ox, y);
            ctx.lineTo(ox + areaW, y);
            ctx.stroke();
          }
          // иллюминаторы
          for (let i = 0; i < 10; i++) {
            const cx = ox + 20 + seedRand(i) * (areaW - 40);
            const cy = oy + 20 + seedRand(i + 99) * (areaH - 40);
            ctx.beginPath();
            ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = loc.accent + "66";
            ctx.fill();
          }
        } else {
          for (let i = 0; i < 34; i++) {
            const cx = ox + seedRand(i) * areaW;
            const cy = oy + seedRand(i + 50) * areaH;
            const r = 2 + seedRand(i + 7) * 5;
            ctx.beginPath();
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx, cy + r);
            ctx.lineTo(cx - r, cy);
            ctx.closePath();
            ctx.fillStyle = loc.wall + "33";
            ctx.fill();
          }
        }

        // Сетка пола
        ctx.strokeStyle = "rgba(255,255,255,0.035)";
        ctx.lineWidth = 1;
        for (let x = 0; x <= data.cols; x++) {
          ctx.beginPath();
          ctx.moveTo(ox + x * cell, oy);
          ctx.lineTo(ox + x * cell, oy + data.rows * cell);
          ctx.stroke();
        }
        for (let y = 0; y <= data.rows; y++) {
          ctx.beginPath();
          ctx.moveTo(ox, oy + y * cell);
          ctx.lineTo(ox + data.cols * cell, oy + y * cell);
          ctx.stroke();
        }

        // Выход — шлюз с космолётом
        const ex = ox + data.exit.x * cell + cell / 2;
        const ey = oy + data.exit.y * cell + cell / 2;
        ctx.fillStyle = "rgba(127,176,105,0.22)";
        ctx.beginPath();
        ctx.arc(ex, ey, cell * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = loc.accent;
        ctx.strokeStyle = "#f2ede3";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 10);
        ctx.lineTo(ex + 7, ey + 6);
        ctx.lineTo(ex, ey + 2);
        ctx.lineTo(ex - 7, ey + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Стены
        ctx.strokeStyle = loc.wall;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (let y = 0; y < data.rows; y++) {
          for (let x = 0; x < data.cols; x++) {
            const w = data.walls[y][x];
            const px = ox + x * cell;
            const py = oy + y * cell;
            if (w & 1) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px + cell, py);
              ctx.stroke();
            }
            if (w & 8) {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px, py + cell);
              ctx.stroke();
            }
            if (x === data.cols - 1 && w & 2) {
              ctx.beginPath();
              ctx.moveTo(px + cell, py);
              ctx.lineTo(px + cell, py + cell);
              ctx.stroke();
            }
            if (y === data.rows - 1 && w & 4) {
              ctx.beginPath();
              ctx.moveTo(px, py + cell);
              ctx.lineTo(px + cell, py + cell);
              ctx.stroke();
            }
          }
        }

        // Ваня в лабиринте
        drawVanya(ctx, lab.px, lab.py, 0.62, false, Math.floor(g.t * 6));
      }

      if (level.kind === "roadHome") {
        /* Цели: астероиды и инопланетные тарелки */
        for (const t of g.targets) {
          ctx.save();
          ctx.translate(t.x, t.y);
          if (t.kind === "saucer") {
            // тарелка: купол + диск, с бликом
            ctx.fillStyle = "#8fd6a8";
            ctx.strokeStyle = "#2f6b45";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(0, 0, t.r, t.r * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, -t.r * 0.18, t.r * 0.5, Math.PI, Math.PI * 2);
            ctx.fillStyle = "#c8f4d8";
            ctx.fill();
            ctx.stroke();
            for (let i = -1; i <= 1; i++) {
              ctx.beginPath();
              ctx.arc(i * t.r * 0.5, 0, 2.2, 0, Math.PI * 2);
              ctx.fillStyle = "#ffd24a";
              ctx.fill();
            }
          } else {
            // астероид: неровный камень
            ctx.fillStyle = "#a0684a";
            ctx.strokeStyle = "#5c3a28";
            ctx.lineWidth = 2;
            ctx.beginPath();
            const pts = 7;
            for (let i = 0; i < pts; i++) {
              const a = (i / pts) * Math.PI * 2;
              const rr = t.r * (0.75 + ((i * 37) % 10) / 26);
              const px = Math.cos(a) * rr;
              const py = Math.sin(a) * rr;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "rgba(0,0,0,0.18)";
            ctx.beginPath();
            ctx.arc(-t.r * 0.25, -t.r * 0.2, t.r * 0.22, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        /* Пули */
        for (const b of g.bullets) {
          ctx.fillStyle = "#ffe07a";
          ctx.shadowColor = "#ffc93c";
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.roundRect(b.x - 2, b.y - 9, 4, 14, 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        /* Взрывы */
        for (const bm of g.booms) {
          const k = bm.t / 0.45;
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = bm.kind === "saucer" ? "#a8f0c0" : "#ffb45c";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bm.x, bm.y, 8 + k * 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bm.x, bm.y, 4 + k * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        /* Корабль Вани */
        const shipY = H - 46;
        ctx.save();
        ctx.translate(g.vx, shipY);
        ctx.fillStyle = "#f2f0ea";
        ctx.strokeStyle = "#1d3557";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(13, 10);
        ctx.lineTo(0, 4);
        ctx.lineTo(-13, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#3aa0d8";
        ctx.beginPath();
        ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // пламя
        const fl = 6 + Math.sin(g.t * 22) * 3;
        ctx.fillStyle = "#ffb45c";
        ctx.beginPath();
        ctx.moveTo(-4, 10);
        ctx.lineTo(0, 10 + fl);
        ctx.lineTo(4, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (level.kind === "dodge" && g.breakout) {
        const bk = g.breakout as BreakoutState;

        /* плитки метеорного потока */
        for (const b of bk.bricks) {
          if (!b.alive) continue;
          const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
          grad.addColorStop(0, b.color);
          grad.addColorStop(1, "rgba(10,15,22,0.55)");
          ctx.fillStyle = grad;
          ctx.strokeStyle = b.hp < b.maxHp ? "#f2ede3" : "rgba(242,237,227,0.35)";
          ctx.lineWidth = b.hp < b.maxHp ? 2 : 1;
          roundRect(ctx, b.x, b.y, b.w, b.h, 6);
          ctx.fill();
          ctx.stroke();
          /* крапинки «метеорита» */
          ctx.fillStyle = "rgba(10,15,22,0.28)";
          ctx.beginPath();
          ctx.arc(b.x + b.w * 0.32, b.y + b.h * 0.42, 2.2, 0, Math.PI * 2);
          ctx.arc(b.x + b.w * 0.66, b.y + b.h * 0.62, 3, 0, Math.PI * 2);
          ctx.fill();
          if (b.bonus) {
            ctx.fillStyle = "#fff6e6";
            ctx.font = "bold 10px system-ui";
            ctx.textAlign = "center";
            ctx.fillText("+", b.x + b.w / 2, b.y + b.h / 2 + 4);
            ctx.textAlign = "left";
          }
        }

        /* платформа */
        const px = bk.paddleX - bk.paddleW / 2;
        const py = H - 34;
        const pg = ctx.createLinearGradient(px, py, px, py + 16);
        pg.addColorStop(0, "#ffe6a8");
        pg.addColorStop(1, "#c89b6c");
        ctx.fillStyle = pg;
        roundRect(ctx, px, py, bk.paddleW, 14, 7);
        ctx.fill();
        ctx.strokeStyle = "rgba(10,15,22,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        /* мяч со свечением */
        const halo = ctx.createRadialGradient(bk.ballX, bk.ballY, 1, bk.ballX, bk.ballY, bk.ballR * 3);
        halo.addColorStop(0, "rgba(232,163,61,0.55)");
        halo.addColorStop(1, "rgba(232,163,61,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bk.ballX, bk.ballY, bk.ballR * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff6e6";
        ctx.beginPath();
        ctx.arc(bk.ballX, bk.ballY, bk.ballR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (level.kind !== "quiz" && level.kind !== "roadHome" && level.kind !== "maze") {
        drawVanya(ctx, g.vx, g.vy, 1, !!g.flip, Math.floor(g.t * 4));
      }

      /* HUD */
      ctx.fillStyle = "rgba(10,15,22,0.72)";
      ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = "#f2ede3";
      ctx.font = "bold 13px system-ui";
      ctx.textAlign = "left";
      const hud =
        level.kind === "dodge" && g.breakout
          ? `Очки: ${score} · осталось плиток: ${g.breakout.partsLeft}`
          : `Сбито: ${score} / ${level.goal}`;
      ctx.fillText(hud, 14, 22);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e8a33d";
      if (level.kind === "dodge" && g.breakout) {
        const lives = "❤".repeat(Math.max(0, g.breakout.lives));
        ctx.fillText(lives || "—", W - 14, 22);
      } else {
        ctx.fillText(`Уровень ${level.index}`, W - 14, 22);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, level, complete, score, quizList, quizStep]);

  const start = () => {
    unlockAudio();
    reset();
    playSfx("ui");
    setState(level.kind === "quiz" ? "play" : "play");
  };

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] px-3 py-4 text-[#f2ede3] md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="atlas-eyebrow">мини-игра · уровень {level.index}</p>
            <h1 className="atlas-heading text-xl font-bold md:text-2xl">{levelTitle}</h1>
            {scenario && (
              <p className="mt-1 text-[12px] text-[#b8afa2]">{scenario.arrival}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onExit} className="atlas-button">
              ← Назад к уровням
            </button>
          </div>
        </div>

        {level.kind === "quiz" ? (
          <div className="atlas-panel p-4 md:p-6">
            <div className="flex items-start gap-3">
              <Vanya mood={state === "win" ? "happy" : "talk"} size={110} />
              <div className="min-w-0 flex-1">
                {state === "win" ? (
                  <p className="text-lg font-bold text-[#7fb069]">
                    Готово! Правильных ответов: {quizRight} из {quizList.length}
                  </p>
                ) : (
                  <>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#8a8378]">
                      Вопрос {Math.min(quizStep + 1, quizList.length)} из {quizList.length}
                    </p>
                    <p className="atlas-heading mt-1 text-lg font-bold">{quizList[quizStep]?.q}</p>
                    <div className="mt-3 flex flex-col gap-2">
                      {quizList[quizStep]?.options.map((o, i) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => answer(quizList[quizStep], i)}
                          className="atlas-button w-full justify-start text-left text-[13px]"
                        >
                          <span className="text-[#e8a33d]">{i + 1}.</span> {o}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="atlas-panel overflow-hidden p-2">
            <canvas
              ref={canvasRef}
              width={W}
              height={H}
              className="h-auto w-full cursor-crosshair rounded"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / rect.width) * W;
                gameRef.current.mouseX = Math.max(0, Math.min(W, relX));
              }}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / rect.width) * W;
                gameRef.current.mouseX = Math.max(0, Math.min(W, relX));
                if (level.kind === "roadHome") gameRef.current.mouseFire = true;
              }}
              onPointerUp={() => {
                gameRef.current.mouseFire = false;
              }}
              onPointerLeave={() => {
                gameRef.current.mouseFire = false;
              }}
            />
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="max-w-lg text-[11px] leading-4 text-[#b8afa2]">
            {level.kind === "roadHome" && "← → или A D — уклоняйся, Space — стрелять. Сбей все цели."}
            {level.kind === "maze" && "Доведи Ваню до зелёного выхода в правом верхнем углу."}
            {level.kind === "dodge" && "Отбивай мяч платформой и разбей весь метеорный поток. Мышь или стрелки — движение."}
            {level.kind === "quiz" && "Выбери ответ мышью или клавишами 1–3."}
          </p>
          <div className="flex gap-2">
            {state === "ready" && (
              <button type="button" onClick={start} className="atlas-button atlas-button-primary">
                ▶ Начать
              </button>
            )}
            {state === "lose" && (
              <button type="button" onClick={start} className="atlas-button atlas-button-primary">
                ↻ Ещё раз
              </button>
            )}
            {state === "win" && (
              <button type="button" onClick={onExit} className="atlas-button atlas-button-primary">
                Дальше →
              </button>
            )}
          </div>
        </div>

        {scenario ? (
          <div className="atlas-panel mt-3 flex items-start gap-3 p-3 md:p-4">
            <span className="atlas-tab shrink-0" aria-hidden="true">
              💡
            </span>
            <div className="min-w-0">
              <p className="atlas-eyebrow">научный факт · {scenario.name}</p>
              <p className="mt-1 text-[15px] leading-7 text-[#f2ede3] md:text-[16px]">{factText}</p>
              <p className="mt-1 text-[12px] text-[#8a8378]">Источник: {scenario.factSource}</p>
            </div>
          </div>
        ) : (
          <div className="atlas-panel mt-3 flex items-start gap-3 p-3 md:p-4">
            <span className="atlas-tab shrink-0" aria-hidden="true">
              💡
            </span>
            <div className="min-w-0">
              <p className="atlas-eyebrow">Ваня узнал</p>
              <p className="mt-1 text-[15px] leading-7 text-[#f2ede3] md:text-[16px]">{factText}</p>
            </div>
          </div>
        )}
      </div>

      {state === "win" && (
        <div className="pointer-events-none absolute bottom-4 right-4">
          <Vanya
            mood="happy"
            size={130}
            speech={
              scenario
                ? level.index >= 20
                  ? "Мы дома! Последний факт в копилку прошёл верно."
                  : `${scenario.exitNote} Факт открыт!`
                : "Уровень пройден! Вот новый факт о космосе."
            }
          />
        </div>
      )}
    </div>
  );
}
