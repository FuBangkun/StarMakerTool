export type CelestialType = "system" | "planet" | "moon" | "asteroid" | "biome";

export type ExtraStar = {
  name: string;
  starSize: string;
  starType: string;
  starColor: string;
};

export type BodyData = {
  name: string;
  parentSystem: string;
  parentPlanet: string;
  galaxy: "milky_way" | "andromeda";
  posX: string;
  posY: string;
  stars: ExtraStar[];
  habitableZoneMax: string;
  habitableZoneMin: string;
  orbitPhase: string;
  orbitSize: string;
  distanceFromCenter: string;
  relativeTime: string;
  eccentricityX: string;
  eccentricityY: string;
  gravity: string;
  atmospherePressure: string;
  tempMin: string;
  tempMax: string;
  wind: string;
  dayLength: string;
  breathable: boolean;
  solarRadiation: boolean;
  corrosiveAtmo: boolean;
  sunBrightness: string;
  starBrightness: string;
  skyR: string;
  skyG: string;
  skyB: string;
  fogR: string;
  fogG: string;
  fogB: string;
  cloudR: string;
  cloudG: string;
  cloudB: string;
  cloudA: string;
  tier: string;
  genCave: boolean;
  genRavine: boolean;
  crateProb: string;
  stoneBlock: string;
  mapSize: string;
  waterBlock: string;
  waterY: string;
  landerType: string;
  meteorFrequency: string;
  fallDamageModifier: string;
  biomeId: string;
  persistance: string;
  octaves: string;
  height: string;
  intquility: string;
  biomeSize: string;
  waterR: string;
  waterG: string;
  waterB: string;
  foliageR: string;
  foliageG: string;
  foliageB: string;
  grassR: string;
  grassG: string;
  grassB: string;
  surfaceBlock: string;
  subsurfaceBlock: string;
  oreBlock: string;
  replacedBlock: string;
  blockCount: string;
  minY: string;
  maxY: string;
  amountPerChunk: string;
  grassBlock: string;
  groundBlock: string;
  grassCount: string;
  onWater: boolean;
  liquidBlock: string;
  quantity: string;
  precipitation: boolean;
  unreachable: boolean;
  langZh: string;
  langEn: string;
};

export type ProjectEntry = {
  id: string;
  type: CelestialType;
  data: BodyData;
};

export const DEFAULT_BODY: BodyData = {
  name: "",
  parentSystem: "sol",
  parentPlanet: "overworld",
  galaxy: "milky_way",
  posX: "1.5",
  posY: "1.5",
  stars: [{ name: "teststar", starSize: "1.8", starType: "2", starColor: "6" }],
  habitableZoneMax: "2",
  habitableZoneMin: "0.3",
  orbitPhase: "3.14",
  orbitSize: "1.2",
  distanceFromCenter: "2.5",
  relativeTime: "3.9",
  eccentricityX: "0",
  eccentricityY: "0",
  gravity: "0.058",
  atmospherePressure: "1",
  tempMin: "-1",
  tempMax: "1",
  wind: "0",
  dayLength: "24000",
  breathable: false,
  solarRadiation: false,
  corrosiveAtmo: false,
  sunBrightness: "0.5",
  starBrightness: "0.5",
  skyR: "78",
  skyG: "38",
  skyB: "137",
  fogR: "78",
  fogG: "38",
  fogB: "137",
  cloudR: "150",
  cloudG: "150",
  cloudB: "150",
  cloudA: "180",
  tier: "6",
  genCave: true,
  genRavine: false,
  crateProb: "0",
  stoneBlock: "minecraft:concrete:11",
  mapSize: "1000",
  waterBlock: "",
  waterY: "64",
  landerType: "-1",
  meteorFrequency: "100",
  fallDamageModifier: "0.3",
  biomeId: "",
  persistance: "3",
  octaves: "4",
  height: "32",
  intquility: "1",
  biomeSize: "2",
  waterR: "0",
  waterG: "0",
  waterB: "0",
  foliageR: "0",
  foliageG: "0",
  foliageB: "0",
  grassR: "0",
  grassG: "0",
  grassB: "0",
  surfaceBlock: "minecraft:concrete",
  subsurfaceBlock: "minecraft:concrete",
  oreBlock: "minecraft:concrete",
  replacedBlock: "minecraft:concrete",
  blockCount: "0",
  minY: "12",
  maxY: "30",
  amountPerChunk: "1",
  grassBlock: "minecraft:tallgrass:1",
  groundBlock: "minecraft:grass",
  grassCount: "5",
  onWater: false,
  liquidBlock: "",
  quantity: "1",
  precipitation: false,
  unreachable: false,
  langZh: "",
  langEn: ""
};

export type GlobalData = {
  extraLangEntries: string;
  packDescription: string;
};

export const TYPE_OPTIONS: Array<{ id: CelestialType; label: string; hint: string }> = [
  { id: "system", label: "恒星系", hint: "定义主恒星、宜居带与星系坐标" },
  { id: "planet", label: "行星", hint: "围绕恒星系公转并控制地表参数" },
  { id: "moon", label: "卫星", hint: "围绕行星公转的子天体" },
  { id: "asteroid", label: "小行星带", hint: "环绕行星的碎石带与矿物生成" },
  { id: "biome", label: "生物群系", hint: "定义地表形态、方块与矿脉" },
];

const _typeCounters: Record<CelestialType, number> = {
  system: 0, planet: 0, moon: 0, asteroid: 0, biome: 0,
};

export function createEntry(type: CelestialType, overrides?: Partial<BodyData>): ProjectEntry {
  _typeCounters[type] += 1;
  return {
    id: `body_${type}_${_typeCounters[type]}`,
    type,
    data: { ...DEFAULT_BODY, name: `${type}_${_typeCounters[type]}`, ...overrides },
  };
}

export interface ExtraLangEntry {
  key: string;
  en: string;
  zh: string;
}