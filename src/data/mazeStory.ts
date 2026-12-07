/**
 * «Дорога через станции» — сюжетный лабиринт.
 * На каждом уровне Ваня проходит через новую планету или станцию к шлюзу,
 * у которого ждёт космолёт. Последний рейс ведёт домой, на Землю.
 */

export interface MazeLocation {
  /** id локации */
  id: string;
  name: string;
  /** Тип: планета, станция, пояс, Луна */
  kind: "planet" | "station" | "belt" | "moon";
  /** Цвет стен и пола локации */
  wall: string;
  floor: string;
  accent: string;
  /** Откуда мы сюда прилетели */
  arrival: string;
  /** Что там за шлюзом / на выходе */
  exitNote: string;
  /** Научный факт, который открывается на этом уровне */
  fact: string;
  factSource: string;
}

export const MAZE_LOCATIONS: MazeLocation[] = [
  {
    id: "luna",
    name: "Луна",
    kind: "moon",
    wall: "#4a4a52",
    floor: "#20202a",
    accent: "#d8d3c8",
    arrival: "От Земли нас отвезли на Луну — первую остановку на пути.",
    exitNote: "Космолёт «Селена» ждёт у южного шлюза.",
    fact: "На Луне нет атмосферы, поэтому следы астронавтов миссии «Аполлон-11» сохранятся миллионы лет.",
    factSource: "NASA",
  },
  {
    id: "mks",
    name: "МКС",
    kind: "station",
    wall: "#3d5a7a",
    floor: "#16202b",
    accent: "#8fb3d4",
    arrival: "Селена причалила к Международной космической станции.",
    exitNote: "У стыковочного узла стоит «Союз».",
    fact: "МКС летит со скоростью около 7,66 км/с и делает полный оборот вокруг Земли примерно за 92 минуты.",
    factSource: "ESA",
  },
  {
    id: "mercury",
    name: "Меркурий",
    kind: "planet",
    wall: "#a09488",
    floor: "#2b2620",
    accent: "#c9b8a8",
    arrival: "«Союз» несёт нас к самой близкой к Солнцу планете.",
    exitNote: "Космолёт «Луноход» ждёт в кратере у станции.",
    fact: "День на Меркурии короче года: сутки длятся 59 земных дней, а год — 88 дней.",
    factSource: "NASA",
  },
  {
    id: "venus",
    name: "Венера",
    kind: "planet",
    wall: "#c9a864",
    floor: "#2e2618",
    accent: "#f6dfa8",
    arrival: "Сквозь облака серной кислоты мы спускаемся на платформу Венеры.",
    exitNote: "На орбитальной станции «Венера-7» нас ждёт корабль.",
    fact: "Венера — самая горячая планета: около +465 °C, хотя она дальше от Солнца, чем Меркурий.",
    factSource: "NASA",
  },
  {
    id: "earth-orbit",
    name: "Околоземная станция",
    kind: "station",
    wall: "#2f6b45",
    floor: "#131c26",
    accent: "#7fb069",
    arrival: "Мы возвращаемся к Земле пересадкой на орбитальную станцию.",
    exitNote: "Корабль «Прогресс» на подходе.",
    fact: "Первый искусственный спутник, «Спутник-1», был запущен 4 октября 1957 года и работал 21 день.",
    factSource: "NASA",
  },
  {
    id: "mars",
    name: "Марс",
    kind: "planet",
    wall: "#b9603a",
    floor: "#2a1410",
    accent: "#e07a4f",
    arrival: "Красная планета: купола и коридоры марсианской базы.",
    exitNote: "У выхода — корабль к Юпитеру.",
    fact: "В 2021 году вертолёт «Индженьюити» впервые совершил полёт в атмосфере другой планеты — на Марсе.",
    factSource: "NASA",
  },
  {
    id: "belt",
    name: "Пояс астероидов",
    kind: "belt",
    wall: "#6b5a44",
    floor: "#1a1712",
    accent: "#a89a88",
    arrival: "Через пояс астероидов надо пройти к шлюзу на Церере.",
    exitNote: "У Цереры ждёт грузовой корабль.",
    fact: "Пояс астероидов — не плотное кольцо: расстояния между камнями измеряются миллионами километров.",
    factSource: "NASA",
  },
  {
    id: "jupiter",
    name: "Юпитер",
    kind: "planet",
    wall: "#8a6a44",
    floor: "#231a12",
    accent: "#d9b478",
    arrival: "Станция на орбите Юпитера: огромные коридоры у облачных слоёв.",
    exitNote: "Корабль «Галилео» ждёт у шлюза.",
    fact: "Аппарат «Галилео» сбросил в атмосферу Юпитера зонд, который передавал данные, пока его не раздавило давление.",
    factSource: "NASA",
  },
  {
    id: "europa",
    name: "Станция у Европы",
    kind: "station",
    wall: "#3a6a8a",
    floor: "#121b24",
    accent: "#9ec5e0",
    arrival: "Спутник Юпитера Европа — здесь готовят миссию к океану подо льдом.",
    exitNote: "Подлетает корабль к Сатурну.",
    fact: "Под ледяной корой Европы, вероятно, скрывается жидкий океан — его изучают будущие миссии.",
    factSource: "NASA",
  },
  {
    id: "jupiter-red-spot",
    name: "Станция «Красное пятно»",
    kind: "station",
    wall: "#a0563a",
    floor: "#241410",
    accent: "#e78a66",
    arrival: "Мы пролетаем мимо Большого красного пятна — в штормовой зоне.",
    exitNote: "Корабль выхода ждёт за внешним кольцом.",
    fact: "Большое красное пятно на Юпитере — антициклон шириной больше Земли? Оно постепенно уменьшается уже сто лет.",
    factSource: "NASA",
  },
  {
    id: "saturn",
    name: "Сатурн",
    kind: "planet",
    wall: "#b09a6a",
    floor: "#241f14",
    accent: "#f0dfc0",
    arrival: "Кольца Сатурна: коридоры станции идут между ледяными полосами.",
    exitNote: "Корабль «Кассини» ждёт у шлюза.",
    fact: "«Кассини» изучал Сатурн 13 лет и в 2017 году намеренно сгорел в атмосфере планеты.",
    factSource: "NASA",
  },
  {
    id: "titan",
    name: "Станция «Титан»",
    kind: "station",
    wall: "#6a4f7a",
    floor: "#1a1420",
    accent: "#b79fd0",
    arrival: "Титан — спутник Сатурна с густой атмосферой.",
    exitNote: "Нас забирает корабль к Урану.",
    fact: "На Титане идут метановые дожди и текут реки из жидкого метана — как на Земле, но из газа.",
    factSource: "NASA",
  },
  {
    id: "uranus",
    name: "Уран",
    kind: "planet",
    wall: "#6a98a0",
    floor: "#121c1e",
    accent: "#9be3e0",
    arrival: "Уран лежит на боку: станция наклонена вместе с планетой.",
    exitNote: "До Нептуна нас доставит корабль «Вояджер-подобный».",
    fact: "Уран вращается «лёжа на боку»: наклон оси почти 98°, поэтому сезоны длятся по 21 году.",
    factSource: "NASA",
  },
  {
    id: "miranda",
    name: "Станция «Миранда»",
    kind: "station",
    wall: "#7a8a9a",
    floor: "#161b22",
    accent: "#b8c8d8",
    arrival: "Спутник Урана Миранда: глубокие трещины и обрывы под ногами.",
    exitNote: "На выходе ждёт корабль к Нептуну.",
    fact: "У Миранды есть уступ в 20 км высотой — это одна из самых высоких скал в Солнечной системе.",
    factSource: "NASA",
  },
  {
    id: "neptune",
    name: "Нептун",
    kind: "planet",
    wall: "#4a68b0",
    floor: "#111a2e",
    accent: "#8fa8f0",
    arrival: "Самые сильные ветры системы — станция на орбите Нептуна.",
    exitNote: "Корабль уходит к границе системы.",
    fact: "Ветры на Нептуне разгоняются до около 2000 км/ч.",
    factSource: "NASA",
  },
  {
    id: "triton",
    name: "Станция «Тритон»",
    kind: "station",
    wall: "#5a7a8a",
    floor: "#131a20",
    accent: "#a8c8d8",
    arrival: "Тритон, крупнейший спутник Нептуна, вращается навстречу планете.",
    exitNote: "Корабль берёт курс на Пояс Койпера.",
    fact: "Тритон движется в обратную сторону относительно вращения Нептуна — поэтому его ждёт разрушение.",
    factSource: "NASA",
  },
  {
    id: "kuiper",
    name: "Пояс Койпера",
    kind: "belt",
    wall: "#4a5a6a",
    floor: "#10161c",
    accent: "#98aab8",
    arrival: "Граница Солнечной системы: ледяные тела и далёкие миры.",
    exitNote: "Корабль ждёт у выхода из пояса.",
    fact: "Плутон — один из объектов пояса Койпера; в 2015 году зонд «Новые горизонты» пролетел мимо него.",
    factSource: "NASA",
  },
  {
    id: "proxima",
    name: "Станция «Проксима»",
    kind: "station",
    wall: "#6a4a5a",
    floor: "#1a1218",
    accent: "#e0a0c0",
    arrival: "Первая остановка за пределами системы — у Проксимы Центавра.",
    exitNote: "Корабль поворачивает домой.",
    fact: "Проксима Центавра — ближайшая к Солнцу звезда, до неё около 4,24 светового года.",
    factSource: "ESA",
  },
  {
    id: "trappist",
    name: "Станция «TRAPPIST-1»",
    kind: "station",
    wall: "#7a5a3a",
    floor: "#1c1610",
    accent: "#e0b878",
    arrival: "У красного карлика TRAPPIST-1 найдено семь планет земного типа.",
    exitNote: "Последняя пересадка: курс на Землю.",
    fact: "В системе TRAPPIST-1 у одной звезды целых семь планет размером с Землю — рекорд для маленьких звёзд.",
    factSource: "NASA",
  },
  {
    id: "home",
    name: "Земля · дом",
    kind: "planet",
    wall: "#2f6b45",
    floor: "#121c14",
    accent: "#7fd08a",
    arrival: "Ясно-голубая атмосфера: мы дома.",
    exitNote: "Космолёт приземлился. Путь завершён.",
    fact: "С Земли видна только ближайшая часть Вселенной: свет далёких галактик шёл до нас миллиарды лет.",
    factSource: "NASA",
  },
];

export function mazeLocation(levelIndex: number): MazeLocation {
  return MAZE_LOCATIONS[Math.min(MAZE_LOCATIONS.length - 1, Math.max(0, levelIndex - 1))];
}

/** Настоящий лабиринт: рекурсивный «толкающий» алгоритм на сетке. */
export interface MazeData {
  cols: number;
  rows: number;
  /** walls[y][x] — битовая маска: 1 сверху, 2 справа, 4 снизу, 8 слева */
  walls: number[][];
  start: { x: number; y: number };
  exit: { x: number; y: number };
}

export function buildMaze(cols: number, rows: number, seed: number): MazeData {
  let state = seed >>> 0;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const walls: number[][] = Array.from({ length: rows }, () => Array(cols).fill(15));
  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));

  const carve = (startX: number, startY: number) => {
    const stack: [number, number][] = [[startX, startY]];
    visited[startY][startX] = true;
    const dirs: [number, number, number, number][] = [
      [0, -1, 1, 4],
      [1, 0, 2, 8],
      [0, 1, 4, 1],
      [-1, 0, 8, 2],
    ];
    while (stack.length) {
      const [cx, cy] = stack[stack.length - 1];
      const options = dirs.filter(([dx, dy]) => {
        const nx = cx + dx;
        const ny = cy + dy;
        return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny][nx];
      });
      if (!options.length) {
        stack.pop();
        continue;
      }
      const [dx, dy, wallA, wallB] = options[Math.floor(rand() * options.length)];
      const nx = cx + dx;
      const ny = cy + dy;
      walls[cy][cx] &= ~wallA;
      walls[ny][nx] &= ~wallB;
      visited[ny][nx] = true;
      stack.push([nx, ny]);
    }
  };

  carve(0, 0);

  /* Выход — самая дальняя от старта клетка по BFS, чтобы путь был не коротким. */
  const dist: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  dist[0][0] = 0;
  const queue: [number, number][] = [[0, 0]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    const w = walls[y][x];
    const moves: [number, number, number][] = [
      [0, -1, 1],
      [1, 0, 2],
      [0, 1, 4],
      [-1, 0, 8],
    ];
    for (const [dx, dy, bit] of moves) {
      if (w & bit) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || dist[ny][nx] !== -1) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }

  let exit = { x: cols - 1, y: rows - 1 };
  let best = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (dist[y][x] > best) {
        best = dist[y][x];
        exit = { x, y };
      }
    }
  }

  return { cols, rows, walls, start: { x: 0, y: 0 }, exit };
}

/** Размер лабиринта по сложности уровня. */
export function mazeSizeFor(difficulty: number): { cols: number; rows: number } {
  const cols = Math.min(15, 7 + Math.floor(difficulty * 1.7));
  const rows = Math.min(9, 5 + Math.floor(difficulty * 1.1));
  return { cols, rows };
}
