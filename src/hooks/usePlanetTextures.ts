import { useEffect, useRef, useState } from "react";

const TEXTURE_FILES: Record<string, string> = {
  Mercury: "mercury",
  Venus: "venus",
  Earth: "earth",
  Mars: "mars",
  Jupiter: "jupiter",
  Saturn: "saturn",
  Uranus: "uranus",
  Neptune: "neptune",
};

type TextureMap = Record<string, HTMLImageElement>;

let cache: TextureMap | null = null;
let pending: Promise<TextureMap> | null = null;

function loadAll(): Promise<TextureMap> {
  if (cache) return Promise.resolve(cache);
  if (pending) return pending;

  pending = Promise.all(
    Object.entries(TEXTURE_FILES).map(
      ([planet, file]) =>
        new Promise<[string, HTMLImageElement | null]>((resolve) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => resolve([planet, img]);
          img.onerror = () => resolve([planet, null]);
          img.src = `${import.meta.env.BASE_URL}textures/${file}.png`;
        })
    )
  ).then((entries) => {
    const map: TextureMap = {};
    for (const [planet, img] of entries) {
      if (img) map[planet] = img;
    }
    cache = map;
    pending = null;
    return map;
  });

  return pending;
}

export function usePlanetTextures(): TextureMap {
  const [textures, setTextures] = useState<TextureMap>(cache ?? {});
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    if (cache) {
      setTextures(cache);
      return;
    }
    loadAll().then((map) => {
      if (mounted.current) setTextures(map);
    });
    return () => {
      mounted.current = false;
    };
  }, []);

  return textures;
}
