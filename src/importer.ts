import type { BodyData, CelestialType, ExtraLangEntry, ExtraStar, ProjectEntry } from "./types";
import { DEFAULT_BODY } from "./types";

function n(v: unknown, fallback = "0"): string {
  if (v === null || v === undefined) return fallback;
  return String(v);
}

function b(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  return fallback;
}

function parseStars(raw: unknown): ExtraStar[] {
  const stars: any[] = Array.isArray(raw) ? raw : [];
  return stars.map((s: any) => ({
    name: n(s.name, ""),
    starSize: n(s.star_size),
    starType: n(s.star_type),
    starColor: n(s.star_color),
  }));
}

function orbit(raw: any) {
  return raw?.orbit_data || {};
}

function world(raw: any) {
  return raw?.world_data || {};
}

function parseBodyData(raw: any): Partial<BodyData> {
  const o = orbit(raw);
  const w = world(raw);
  const sky = raw.sky || [];
  const fog = raw.fog || [];
  const cloud = raw.cloud || [];
  return {
    orbitPhase: n(o.phase),
    orbitSize: n(o.size),
    distanceFromCenter: n(o.distance_from_center),
    relativeTime: n(o.relative_time),
    eccentricityX: n(o.eccentricityX, "0"),
    eccentricityY: n(o.eccentricityY, "0"),
    gravity: n(raw.gravity),
    atmospherePressure: n(raw.atmosphere_pressure),
    tempMin: Array.isArray(raw.temperature) ? n(raw.temperature[0]) : n(raw.temperature),
    tempMax: Array.isArray(raw.temperature) ? n(raw.temperature[1] ?? raw.temperature[0]) : n(raw.temperature),
    wind: n(raw.wind),
    dayLength: n(raw.day_lenght),
    breathable: b(raw.breathable),
    solarRadiation: b(raw.solar_radiation),
    corrosiveAtmo: b(raw.corrosive_atmo),
    sunBrightness: n(raw.sun_brightness),
    starBrightness: n(raw.star_brightness),
    skyR: n(sky[0]),
    skyG: n(sky[1]),
    skyB: n(sky[2]),
    fogR: n(fog[0]),
    fogG: n(fog[1]),
    fogB: n(fog[2]),
    cloudR: n(cloud[0]),
    cloudG: n(cloud[1]),
    cloudB: n(cloud[2]),
    cloudA: n(cloud[3]),
    tier: n(w.tier),
    genCave: b(w.genCave),
    genRavine: b(w.genRavine),
    crateProb: n(w.crateProb),
    stoneBlock: n(w.stone_block, "minecraft:stone"),
    mapSize: n(w.mapSize),
    waterBlock: n(w.water_block, ""),
    waterY: n(w.waterY),
    landerType: n(w.lander_type),
    meteorFrequency: n(w.meteorFrequency),
    fallDamageModifier: n(w.fallDamageModifier),
    biomeId: Array.isArray(raw.biomes) ? n(raw.biomes[0], "") : "",
    stars: raw.stars
      ? Array.isArray(raw.stars)
        ? raw.stars.map((s: any) => ({
          name: n(s.name),
          starSize: n(s.star_size),
          starType: n(s.star_type),
          starColor: n(s.star_color),
        }))
        : []
      : [],
    precipitation: b(raw.precipitation),
    unreachable: b(raw.unreachable),
  };
}

export function parseJsonToBodyData(type: CelestialType, raw: any): BodyData {
  const base = { ...DEFAULT_BODY };

  switch (type) {
    case "system": {
      const stars = parseStars(raw.stars);
      return {
        ...base,
        name: stars[0]?.name ?? n(raw.name, ""),
        galaxy: raw.galaxy ?? "milky_way",
        posX: n(raw.posX),
        posY: n(raw.posY),
        stars: stars.length > 0 ? stars : [{ name: "", starSize: "1", starType: "2", starColor: "6" }],
        habitableZoneMax: Array.isArray(raw.habitable_zone) ? n(raw.habitable_zone[0]) : "",
        habitableZoneMin: Array.isArray(raw.habitable_zone) ? n(raw.habitable_zone[1] ?? raw.habitable_zone[0]) : "",
      };
    }

    case "planet":
      return {
        ...base,
        ...parseBodyData(raw),
        name: n(raw.name, ""),
        parentSystem: n(raw.parent_system, ""),
      };

    case "moon":
      return {
        ...base,
        ...parseBodyData(raw),
        name: n(raw.name, ""),
        parentPlanet: n(raw.parent_planet, ""),
      };

    case "asteroid": {
      const o = orbit(raw);
      return {
        ...base,
        name: n(raw.name, ""),
        parentPlanet: n(raw.parent_planet, ""),
        orbitPhase: n(o.phase),
        orbitSize: n(o.size),
        distanceFromCenter: n(o.distance_from_center),
        relativeTime: n(o.relative_time),
        eccentricityX: n(o.eccentricityX, "0"),
        eccentricityY: n(o.eccentricityY, "0"),
        tempMin: n(raw.temperature),
        sunBrightness: n(raw.sun_brightness),
        starBrightness: n(raw.star_brightness),
        tier: n(raw.tier),
        stars: [{ name: "", starSize: n(raw.sun_size), starType: "0", starColor: "0" }],
        stoneBlock: Array.isArray(raw.asteroid_blocks) ? raw.asteroid_blocks.join(",") : n(raw.asteroid_blocks, "minecraft:stone"),
        oreBlock: Array.isArray(raw.oregen) ? raw.oregen.map((ore: any) => ore.ore_block).filter(Boolean).join(",") : "minecraft:dirt",
        solarRadiation: b(raw.solar_radiation),
        unreachable: b(raw.unreachable),
      };
    }

    case "biome": {
      const firstOre = raw.oregen?.[0] || {};
      const ore = raw.oregen?.[0] || {};
      const grass = raw.grassgen?.[0] || {};
      const wc = raw.water_color || [];
      const fc = raw.foliage_color || [];
      const gc = raw.grass_color || [];
      return {
        ...base,
        biomeId: n(raw.name ?? raw.biomeId, ""),
        persistance: n(raw.persistance, "3"),
        octaves: n(raw.octaves, "4"),
        height: n(raw.height, "32"),
        intquility: n(raw.intquility, "1"),
        biomeSize: n(raw.biomeSize, "2"),
        waterR: n(wc[0], "0"),
        waterG: n(wc[1], "0"),
        waterB: n(wc[2], "0"),
        foliageR: n(fc[0], "0"),
        foliageG: n(fc[1], "0"),
        foliageB: n(fc[2], "0"),
        grassR: n(gc[0], "0"),
        grassG: n(gc[1], "0"),
        grassB: n(gc[2], "0"),
        surfaceBlock: n(raw.surface_block),
        subsurfaceBlock: n(raw.subsurface_block),
        oreBlock: Array.isArray(raw.oregen) ? raw.oregen.map((ore: any) => ore.ore_block).filter(Boolean).join(",") : n(firstOre.ore_block, ""),
        replacedBlock: n(ore.replaced_block),
        blockCount: n(ore.block_count),
        minY: n(ore.minY),
        maxY: n(ore.maxY),
        amountPerChunk: n(ore.amount_per_chunk),
        grassBlock: n(grass.grass_block),
        groundBlock: n(grass.ground_block),
        grassCount: n(grass.grass_count),
        onWater: b(grass.onWater),
        liquidBlock: n(raw.lakesgen?.liquid_block, ""),
        quantity: n(raw.lakesgen?.quantity),
      };
    }
  }
}

export function inferTypeFromPath(relativePath: string): CelestialType | null {
  if (relativePath.includes("/systems/")) return "system";
  if (relativePath.includes("/planets/")) return "planet";
  if (relativePath.includes("/moons/")) return "moon";
  if (relativePath.includes("/asteroids/")) return "asteroid";
  if (relativePath.includes("/biomes/")) return "biome";
  return null;
}

function fileNameFromPath(relativePath: string): string {
  const parts = relativePath.replace(/\\/g, "/").split("/");
  const last = parts[parts.length - 1] || "";
  return last.replace(/\.json$/i, "");
}

export function parseScannedEntries(
  files: Array<{ relative_path: string; content: string }>
): ProjectEntry[] {
  const bodyFiles = files.filter(
    (f) => f.relative_path.endsWith(".json") && inferTypeFromPath(f.relative_path)
  );

  const typeCounters: Record<CelestialType, number> = {
    system: 0, planet: 0, moon: 0, asteroid: 0, biome: 0,
  };

  const entries: ProjectEntry[] = [];

  for (const file of bodyFiles) {
    const type = inferTypeFromPath(file.relative_path)!;
    let raw: any;
    try {
      raw = JSON.parse(file.content);
    } catch {
      continue;
    }

    const displayName = raw.name ?? fileNameFromPath(file.relative_path);
    if (!raw.name) {
      raw = { ...raw, name: displayName };
    }

    const data = parseJsonToBodyData(type, raw);

    typeCounters[type] += 1;
    entries.push({
      id: `body_${type}_${typeCounters[type]}`,
      type,
      data,
    });
  }

  return entries;
}

export function applyLangFiles(
  files: Array<{ relative_path: string; content: string }>, 
  entries: ProjectEntry[]
): { updatedEntries: ProjectEntry[]; extraLangEntries: ExtraLangEntry[] } {
  const zhFile = files.find((f) => f.relative_path.endsWith("zh_cn.lang"));
  const enFile = files.find((f) => f.relative_path.endsWith("en_us.lang"));

  const extraMap = new Map<string, { en: string; zh: string }>();
  const entryMap = new Map<string, ProjectEntry>();
  const knownGeneratedKeys = new Set<string>();

  entries.forEach((e) => {
    const id = e.type === "biome" ? e.data.biomeId : e.data.name;
    if (id) entryMap.set(id, e);

    if (e.type === "system") {
      knownGeneratedKeys.add(`solarsystem.${id}`);
      e.data.stars.forEach((s, idx) => {
        if (s.name) knownGeneratedKeys.add(idx === 0 ? `star.${s.name}` : `planet.${s.name}`);
      });
    } else if (e.type === "planet") {
      knownGeneratedKeys.add(`planet.${id}`);
    } else if (e.type === "moon" || e.type === "asteroid") {
      knownGeneratedKeys.add(`moon.${id}`);
    } else {
      knownGeneratedKeys.add(id);
    }
  });

  const processFile = (content: string, lang: 'zh' | 'en') => {
    content.split(/\r?\n/).forEach(line => {
      if (!line.trim() || !line.includes("=")) return;
      const [key, ...val] = line.split("=").map(s => s.trim());
      const value = val.join("=");

      let matchName = key;
      if (key.startsWith("solarsystem.")) matchName = key.replace("solarsystem.", "");
      else if (key.startsWith("planet.")) matchName = key.replace("planet.", "");
      else if (key.startsWith("moon.")) matchName = key.replace("moon.", "");

      const targetEntry = entryMap.get(matchName);
      if (targetEntry) {
        if (lang === 'zh') targetEntry.data.langZh = value;
        else targetEntry.data.langEn = value;
      } else if (!knownGeneratedKeys.has(key)) {
        const existing = extraMap.get(key) || { en: "", zh: "" };
        existing[lang] = value;
        extraMap.set(key, existing);
      }
    });
  };

  if (enFile) processFile(enFile.content, 'en');
  if (zhFile) processFile(zhFile.content, 'zh');

  const extraLangEntries: ExtraLangEntry[] = Array.from(extraMap.entries()).map(([key, val]) => ({
    key,
    en: val.en,
    zh: val.zh
  }));

  return { updatedEntries: entries, extraLangEntries };
}

export function extractPackDescription(files: Array<{ relative_path: string; content: string }>): string {
  const mcmeta = files.find(f => f.relative_path === "pack.mcmeta");
  if (mcmeta) {
    try {
      const json = JSON.parse(mcmeta.content);
      if (json?.pack?.description) return json.pack.description;
    } catch {
    }
  }
  return "StarMaker Celestial Pack";
}