/**
 * Звук «Космоскопа» — синтез через Web Audio.
 *
 * Здесь нет ни одного аудиофайла: все эффекты и фоновая музыка
 * генерируются на лету из осцилляторов. Поэтому нет проблем
 * с авторскими правами и лицензиями, а вес приложения не растёт.
 */

export type SfxName =
  | "ui"
  | "click"
  | "back"
  | "shoot"
  | "explode"
  | "bounce"
  | "win"
  | "lose"
  | "coin"
  | "star";

const STORAGE_KEY = "kosmoskop-audio";

interface AudioSettings {
  sound: boolean;
  music: boolean;
}

let settings: AudioSettings = { sound: true, music: true };

function loadSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { sound: true, music: true };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      sound: parsed.sound !== false,
      music: parsed.music !== false,
    };
  } catch {
    return { sound: true, music: true };
  }
}

settings = loadSettings();

export function getAudioSettings(): AudioSettings {
  return { ...settings };
}

export function setAudioSettings(next: Partial<AudioSettings>): AudioSettings {
  settings = { ...settings, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* хранилище может быть недоступно */
  }
  if (!settings.music) stopMusic();
  else if (musicWanted) startMusic();
  return { ...settings };
}

let ctx: AudioContext | null = null;

/** Контекст создаётся только после жеста пользователя — иначе браузер его блокирует. */
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Разбудить звук по первому касанию/клику. */
export function unlockAudio(): void {
  getCtx();
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  slideTo?: number,
  delay = 0
): void {
  const ac = getCtx();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), start + duration);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function noise(duration: number, volume: number, filterFrom: number, filterTo: number): void {
  const ac = getCtx();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(filterFrom, ac.currentTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterTo), ac.currentTime + duration);
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start();
  src.stop(ac.currentTime + duration);
}

export function playSfx(name: SfxName): void {
  if (!settings.sound) return;
  switch (name) {
    case "ui":
      tone(520, 0.07, "sine", 0.06, 660);
      break;
    case "click":
      tone(760, 0.06, "triangle", 0.07, 980);
      break;
    case "back":
      tone(420, 0.09, "sine", 0.06, 300);
      break;
    case "shoot":
      tone(880, 0.09, "square", 0.035, 300);
      break;
    case "explode":
      noise(0.28, 0.16, 1800, 120);
      tone(150, 0.22, "sawtooth", 0.05, 55);
      break;
    case "bounce":
      tone(300, 0.06, "square", 0.05, 420);
      break;
    case "win":
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.08, undefined, i * 0.11));
      break;
    case "lose":
      [440, 370, 294].forEach((f, i) => tone(f, 0.26, "sine", 0.07, undefined, i * 0.13));
      break;
    case "coin":
      tone(988, 0.08, "triangle", 0.06, 1318);
      break;
    case "star":
      tone(1318, 0.1, "sine", 0.05, 1760);
      break;
  }
}

/* ------------------------------------------------------------------ */
/* Фоновая музыка: медленный космический эмбиент из отдельных аккордов */
/* ------------------------------------------------------------------ */

let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicWanted = false;

/** Пентатоника — звучит «космически» и не конфликтует сама с собой. */
const CHORDS: number[][] = [
  [220.0, 261.63, 329.63],
  [196.0, 246.94, 293.66],
  [174.61, 220.0, 261.63],
  [196.0, 261.63, 329.63],
];

function playChord(notes: number[]): void {
  const ac = getCtx();
  if (!ac) return;
  notes.forEach((freq, idx) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.value = freq;
    const vol = 0.028 / (idx + 1);
    const now = ac.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 1.6);
    gain.gain.linearRampToValueAtTime(0.0001, now + 6.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 6.4);
  });
}

export function startMusic(): void {
  if (!settings.music) return;
  musicWanted = true;
  if (musicTimer) return;
  const ac = getCtx();
  if (!ac) return;
  let step = 0;
  const tick = () => {
    if (!settings.music) return;
    playChord(CHORDS[step % CHORDS.length]);
    step += 1;
  };
  tick();
  musicTimer = setInterval(tick, 6200);
}

export function stopMusic(): void {
  musicWanted = false;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function isMusicPlaying(): boolean {
  return musicTimer !== null;
}
