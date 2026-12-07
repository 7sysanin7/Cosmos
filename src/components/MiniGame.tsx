import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Vanya from "./Vanya";
import { LevelConfig, factForPlanet } from "../data/miniGameLevels";

interface Props {
  level: LevelConfig;
  onExit: () => void;
  onComplete: (level: LevelConfig, stars: number) => void;
}

const W = 720;
const H = 440;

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

const FLOOR = "#2c4a6b";

function drawVanya(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, flip: boolean, frame: number) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(scale, scale);
  const bob = [0, -1, 0, 1][frame % 4];

  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 26, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.fillStyle = "#d97b3a";
  ctx.strokeStyle = "#1d3557";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-12, -8, 24, 18, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f2f0ea";
  ctx.beginPath();
  ctx.roundRect(-9, -16, 18, 22, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#3aa0d8";
  ctx.beginPath();
  ctx.roundRect(-5, -6, 10, 7, 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -26, 14, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -25, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = "#bfe3f7";
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffd7b3";
  ctx.beginPath();
  ctx.ellipse(0, -24, 7.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1d3557";
  ctx.beginPath();
  ctx.arc(-3, -26, 1.6, 0, Math.PI * 2);
  ctx.arc(3, -26, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -21.5, 2.2, 0, Math.PI);
  ctx.stroke();

  ctx.fillStyle = "#f2f0ea";
  ctx.beginPath();
  ctx.roundRect(-16, -14, 5, 13, 2.5);
  ctx.roundRect(11, -14, 5, 13, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e07a2f";
  ctx.beginPath();
  ctx.roundRect(-8, 4, 6, 12, 3);
  ctx.roundRect(2, 4, 6, 12, 3);
  ctx.fill();
  ctx.stroke();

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
      vy: H / 2,
      stars: [] as { x: number; y: number; got: boolean }[],
      goal: level.goal,
      t: 0,
      meteors: [] as { x: number; y: number; vx: number; vy: number; r: number }[],
      maze: [] as { x: number; y: number; w: number; h: number }[],
      collected: 0,
    };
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

    const buildMaze = () => {
      const g = gameRef.current;
      g.maze = [];
      g.maze.push({ x: 0, y: 0, w: W, h: 28 });
      g.maze.push({ x: 0, y: H - 28, w: W, h: 28 });
      g.maze.push({ x: 0, y: 0, w: 28, h: H });
      g.maze.push({ x: W - 28, y: 0, w: 28, h: H });
      const cols = 5;
      const rows = 3;
      const cw = (W - 56) / cols;
      const ch = (H - 56) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if ((r * cols + c + level.index) % 2 === 0) continue;
          const wide = cw * 0.62;
          const x = 28 + c * cw + (cw - wide) / 2;
          const y = 28 + r * ch + ch / 2 - 6;
          g.maze.push({ x, y, w: wide, h: 12 });
        }
      }
      g.vx = 40;
      g.vy = H - 40;
    };

    if (level.kind === "maze") buildMaze();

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
            const blocked = g.maze.some(
              (m: any) => nx > m.x - 14 && nx < m.x + m.w + 14 && ny > m.y - 14 && ny < m.y + m.h + 14
            );
            if (!blocked) {
              g.vx = nx;
              g.vy = ny;
            }
          } else {
            g.vx = nx;
            g.vy = ny;
          }
        }

        if (level.kind === "collect") {
          if (g.stars.length === 0) {
            for (let i = 0; i < level.goal; i++) {
              g.stars.push({
                x: 60 + Math.random() * (W - 120),
                y: 80 + Math.random() * (H - 140),
                got: false,
              });
            }
          }
          for (const s of g.stars) {
            if (!s.got && Math.hypot(s.x - g.vx, s.y - g.vy) < 30) {
              s.got = true;
              g.collected += 1;
              setScore(g.collected);
              if (g.collected >= level.goal) complete(3);
            }
          }
        }

        if (level.kind === "dodge") {
          g.spawn = (g.spawn ?? 0) + dt;
          const interval = Math.max(0.18, 0.7 - level.difficulty * 0.05);
          if (g.spawn > interval) {
            g.spawn = 0;
            const side = Math.floor(Math.random() * 4);
            const speed = 90 + level.difficulty * 30;
            let x = 0;
            let y = 0;
            if (side === 0) { x = Math.random() * W; y = 40; }
            if (side === 1) { x = Math.random() * W; y = H; }
            if (side === 2) { x = 0; y = Math.random() * H; }
            if (side === 3) { x = W; y = Math.random() * H; }
            const ang = Math.atan2(g.vy - y, g.vx - x) + (Math.random() - 0.5) * 0.5;
            g.meteors.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: 8 + Math.random() * 8 });
          }
          for (const m of g.meteors) {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            if (Math.hypot(m.x - g.vx, m.y - g.vy) < m.r + 16) {
              setState("lose");
            }
          }
          g.meteors = g.meteors.filter((m: any) => m.x > -60 && m.x < W + 60 && m.y > -60 && m.y < H + 60);
          setScore(Math.floor(g.t));
          if (g.t >= level.goal) complete(3);
        }

        if (level.kind === "maze") {
          if (g.vx > W - 60 && g.vy < 80) complete(3);
        }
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

      if (level.kind === "maze") {
        ctx.fillStyle = FLOOR;
        for (const m of g.maze) {
          ctx.fillStyle = "#3d5a7a";
          ctx.beginPath();
          ctx.roundRect(m.x, m.y, m.w, m.h, 4);
          ctx.fill();
          ctx.strokeStyle = "#8fb3d4";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.fillStyle = "#7fb069";
        ctx.beginPath();
        ctx.roundRect(W - 58, 30, 26, 44, 6);
        ctx.fill();
        ctx.fillStyle = "#f2ede3";
        ctx.font = "bold 11px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("ВЫХОД", W - 45, 56);
      }

      if (level.kind === "collect") {
        for (const s of g.stars) {
          if (s.got) continue;
          ctx.save();
          ctx.translate(s.x, s.y + Math.sin(g.t * 3 + s.x) * 4);
          ctx.fillStyle = "#ffd24a";
          ctx.strokeStyle = "#b8791a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
            const a2 = a + Math.PI / 5;
            ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
            ctx.lineTo(Math.cos(a2) * 5, Math.sin(a2) * 5);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      if (level.kind === "dodge") {
        for (const m of g.meteors) {
          ctx.fillStyle = "#a0684a";
          ctx.strokeStyle = "#5c3a28";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      if (level.kind !== "quiz") {
        drawVanya(ctx, g.vx, g.vy, 1, !!g.flip, Math.floor(g.t * 4));
      }

      /* HUD */
      ctx.fillStyle = "rgba(10,15,22,0.72)";
      ctx.fillRect(0, 0, W, 34);
      ctx.fillStyle = "#f2ede3";
      ctx.font = "bold 13px system-ui";
      ctx.textAlign = "left";
      const hud =
        level.kind === "dodge"
          ? `Продержись: ${score} / ${level.goal} с`
          : `Собрано: ${score} / ${level.goal}`;
      ctx.fillText(hud, 14, 22);
      ctx.textAlign = "right";
      ctx.fillStyle = "#e8a33d";
      ctx.fillText(`Уровень ${level.index}`, W - 14, 22);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, level, complete, score, quizList, quizStep]);

  const start = () => {
    reset();
    setState(level.kind === "quiz" ? "play" : "play");
  };

  return (
    <div className="relative h-screen w-full overflow-y-auto bg-[#0a0f16] px-3 py-4 text-[#f2ede3] md:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="atlas-eyebrow">мини-игра · уровень {level.index}</p>
            <h1 className="atlas-heading text-xl font-bold md:text-2xl">{level.title}</h1>
          </div>
          <button type="button" onClick={onExit} className="atlas-button">
            ← Назад к уровням
          </button>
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
            <canvas ref={canvasRef} width={W} height={H} className="h-auto w-full rounded" />
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="max-w-lg text-[11px] leading-4 text-[#b8afa2]">
            {level.kind === "collect" && "Стрелки или WASD — ходить, собирай звёзды."}
            {level.kind === "maze" && "Доведи Ваню до зелёного выхода в правом верхнем углу."}
            {level.kind === "dodge" && "Уклоняйся от метеоров. Продержись нужное время."}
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

        <p className="mt-2 text-[11px] text-[#8a8378]">
          Ваня узнал: {factForPlanet(level.planet, level.factSeed)}
        </p>
      </div>

      {state === "win" && (
        <div className="pointer-events-none absolute bottom-4 right-4">
          <Vanya mood="happy" size={130} speech="Уровень пройден! Вот новый факт о космосе." />
        </div>
      )}
    </div>
  );
}
