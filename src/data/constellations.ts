import raw from "./constellationsFull.json";

/**
 * Все созвездия неба: 88 международных созвездий + Змееносец.
 * Координаты получены из открытого набора линий созвездий (d3-celestial,
 * данные IAU) и спроецированы на равнопромежуточную карту 0..100.
 * Это настоящие звёздные схемы, а не выдуманные рисунки.
 */
export interface FullConstellation {
  /** Сокращение IAU: Ori, UMa, … */
  id: string;
  nameRu: string;
  /** 1 — самые известные, 99 — редко используемые. */
  rank: number;
  /** Координаты звёзд на карте, 0..100. */
  stars: [number, number][];
  /** Пары индексов в `stars`, которые нужно соединить линиями. */
  lines: [number, number][];
}

export const FULL_CONSTELLATIONS = raw as FullConstellation[];

export const CONSTELLATIONS_TOTAL = FULL_CONSTELLATIONS.length;

/** Созвездия, для которых есть рисованный силуэт. */
export const ART_CONSTELLATIONS = new Set([
  "Ori",
  "UMa",
  "Cas",
  "Sco",
  "Leo",
  "Cyg",
  "Lyr",
  "Gem",
]);

export function fullConstellationSearch(query: string): FullConstellation[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return FULL_CONSTELLATIONS.filter(
    (c) => c.nameRu.toLowerCase().includes(q) || c.id.toLowerCase().startsWith(q)
  ).slice(0, 8);
}

/** Рукописные подробности для самых известных созвездий. */
export const CONSTELLATION_DETAILS: Record<string, { description: string; funFact: string }> = {
  Ori: {
    description: "Охотник — одно из самых узнаваемых созвездий. Видно из любой точки Земли!",
    funFact: "Три звезды пояса Ориона указывают на Сириус — самую яркую звезду неба!",
  },
  UMa: {
    description: "Знаменитый ковш — астеризм внутри этого созвездия. Помогает найти Полярную звезду!",
    funFact: "Если продлить линию через две звезды ковша, найдёшь Полярную звезду!",
  },
  Cas: {
    description: "Форма буквы W или M на небе. Названа в честь эфиопской царицы из древних мифов.",
    funFact: "Кассиопея видна круглый год! Она никогда не заходит за горизонт в северном полушарии.",
  },
  Sco: {
    description: "Огромное летнее созвездие с ярким красным сердцем — Антаресом.",
    funFact: "Антарес — «глаз» Скорпиона — настолько огромен, что мог бы поглотить орбиту Марса!",
  },
  Leo: {
    description: "Весеннее созвездие. Яркий Регул — это сердце Льва!",
    funFact: "Регул вращается так быстро, что имеет форму тыквы, а не шара!",
  },
  Cyg: {
    description: "Летний крест — красивая крестообразная фигура в Млечном Пути.",
    funFact: "Денеб в хвосте Лебедя — одна из самых мощных известных звёзд.",
  },
  Lyr: {
    description: "Маленькое, но яркое созвездие с Вегой — одной из ярчайших звёзд неба.",
    funFact: "Вега была полярной звездой 12 000 лет назад и снова ею станет.",
  },
  Gem: {
    description: "Два брата-близнеца Кастор и Поллукс. Яркое зимнее созвездие.",
    funFact: "Поллукс имеет свою планету! Она в 2.3 раза тяжелее Юпитера.",
  },
};

export function detailsFor(id: string, starsCount: number): { description: string; funFact: string } {
  return (
    CONSTELLATION_DETAILS[id] ?? {
      description:
        "Официальное созвездие неба, утверждённое Международным астрономическим союзом в 1922 году. Границы созвездий — это участки неба, а не только фигуры из звёзд.",
      funFact: `На этой схеме соединены ${starsCount} звёзд так, как их традиционно рисуют в звёздных атласах.`,
    }
  );
}
