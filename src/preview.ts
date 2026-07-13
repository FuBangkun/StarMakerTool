import type { BodyData, CelestialType } from "./types";
import { parseFloat, parseInteger } from "./utils";

function splitToCleanArray(str: string): string[] {
  return str.split(",").map(s => s.trim()).filter(Boolean);
}

function buildSystemPreview(d: BodyData) {
  const stars = d.stars.map((s) => ({
    name: s.name,
    star_size: parseFloat(s.starSize),
    star_type: parseInteger(s.starType),
    star_color: parseInteger(s.starColor),
  }));
  return {
    galaxy: d.galaxy,
    posX: parseFloat(d.posX),
    posY: parseFloat(d.posY),
    stars,
    habitable_zone: [parseFloat(d.habitableZoneMax), parseFloat(d.habitableZoneMin)],
  };
}

function buildBiomePreview(d: BodyData) {
  const ores = splitToCleanArray(d.oreBlock);
  const oregen = ores.length > 0 ? ores.map(block => ({
    ore_block: block,
    replaced_block: d.replacedBlock,
    block_count: parseInteger(d.blockCount),
    minY: parseInteger(d.minY),
    maxY: parseInteger(d.maxY),
    amount_per_chunk: parseInteger(d.amountPerChunk),
  })) : [];

  return {
    persistance: parseInteger(d.persistance),
    octaves: parseInteger(d.octaves),
    height: parseInteger(d.height),
    intquility: parseInteger(d.intquility),
    biomeSize: parseFloat(d.biomeSize),
    water_color: [parseInteger(d.waterR), parseInteger(d.waterG), parseInteger(d.waterB)],
    foliage_color: [parseInteger(d.foliageR), parseInteger(d.foliageG), parseInteger(d.foliageB)],
    grass_color: [parseInteger(d.grassR), parseInteger(d.grassG), parseInteger(d.grassB)],
    surface_block: d.surfaceBlock,
    subsurface_block: d.subsurfaceBlock,
    oregen: oregen,
    grassgen: [
      {
        grass_block: d.grassBlock,
        ground_block: d.groundBlock,
        grass_count: parseInteger(d.grassCount),
        onWater: d.onWater,
      },
    ],
    lakesgen: { liquid_block: d.liquidBlock, quantity: parseInteger(d.quantity) },
  };
}

function buildBodyBase(d: BodyData) {
  return {
    orbit_data: {
      phase: parseFloat(d.orbitPhase),
      size: parseFloat(d.orbitSize),
      distance_from_center: parseFloat(d.distanceFromCenter),
      relative_time: parseFloat(d.relativeTime),
      eccentricityX: parseFloat(d.eccentricityX),
      eccentricityY: parseFloat(d.eccentricityY),
    },
    gravity: parseFloat(d.gravity),
    atmosphere_pressure: parseFloat(d.atmospherePressure),
    temperature: [parseFloat(d.tempMin), parseFloat(d.tempMax)],
    wind: parseFloat(d.wind),
    day_lenght: parseInteger(d.dayLength),
    breathable: d.breathable,
    solar_radiation: d.solarRadiation,
    corrosive_atmo: d.corrosiveAtmo,
    sun_brightness: parseFloat(d.sunBrightness),
    star_brightness: parseFloat(d.starBrightness),
    sky: [parseInteger(d.skyR), parseInteger(d.skyG), parseInteger(d.skyB)],
    fog: [parseInteger(d.fogR), parseInteger(d.fogG), parseInteger(d.fogB)],
    cloud: [parseInteger(d.cloudR), parseInteger(d.cloudG), parseInteger(d.cloudB), parseInteger(d.cloudA)],
    world_data: {
      tier: parseInteger(d.tier),
      genCave: d.genCave,
      genRavine: d.genRavine,
      crateProb: parseInteger(d.crateProb),
      stone_block: d.stoneBlock,
      mapSize: parseFloat(d.mapSize),
      water_block: d.waterBlock,
      waterY: parseInteger(d.waterY),
      lander_type: parseInteger(d.landerType),
      meteorFrequency: parseFloat(d.meteorFrequency),
      fallDamageModifier: parseFloat(d.fallDamageModifier),
    },
    biomes: splitToCleanArray(d.biomeId),
    sun_size: parseFloat(d.stars[0]?.starSize ?? "1"),
    precipitation: d.precipitation,
    unreachable: d.unreachable,
  };
}

function buildAsteroidPreview(d: BodyData) {
  const ores = splitToCleanArray(d.oreBlock);
  const oregen = ores.map(block => ({ ore_block: block }));

  return {
    parent_planet: d.parentPlanet,
    orbit_data: {
      phase: parseFloat(d.orbitPhase),
      size: parseFloat(d.orbitSize),
      distance_from_center: parseFloat(d.distanceFromCenter),
      relative_time: parseFloat(d.relativeTime),
      eccentricityX: parseFloat(d.eccentricityX),
      eccentricityY: parseFloat(d.eccentricityY),
    },
    temperature: parseFloat(d.tempMin),
    solar_radiation: d.solarRadiation,
    sun_brightness: parseFloat(d.sunBrightness),
    star_brightness: parseFloat(d.starBrightness),
    tier: parseInteger(d.tier),
    sun_size: parseFloat(d.stars[0]?.starSize ?? "1"),
    unreachable: d.unreachable,
    asteroid_blocks: splitToCleanArray(d.stoneBlock),
    oregen: oregen,
  };
}

export function buildPreview(type: CelestialType, data: BodyData): object {
  switch (type) {
    case "system":
      return buildSystemPreview(data);
    case "planet":
      return { parent_system: data.parentSystem, ...buildBodyBase(data) };
    case "moon":
      return { parent_planet: data.parentPlanet, ...buildBodyBase(data) };
    case "asteroid":
      return buildAsteroidPreview(data);
    case "biome":
      return buildBiomePreview(data);
  }
}