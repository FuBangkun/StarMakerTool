import type { BodyData, CelestialType, ExtraLangEntry, ProjectEntry } from "./types";
import { buildPreview } from "./preview";

export function parseFloat(value: string, fallback = 0): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseInteger(value: string, fallback = 0): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function bodyFileName(type: CelestialType, d: BodyData): string {
  const name = type === "biome" ? d.biomeId : d.name;
  const dirs: Record<CelestialType, string> = {
    system: "systems",
    planet: "planets",
    moon: "moons",
    asteroid: "asteroids",
    biome: "biomes",
  };
  const dir = dirs[type] || "biomes";
  return `assets/starsources/bodies/${dir}/${name}.json`;
}

export type ZipEntry = { path: string; content: string };

function langEntries(type: CelestialType, d: BodyData): { zh: string[]; en: string[] } {
  const zh: string[] = [];
  const en: string[] = [];

  if (!d.langZh && !d.langEn) return { zh, en };

  const bodyName = type === "biome" ? d.biomeId : d.name;

  if (d.langZh) {
    if (type === "system") zh.push(`solarsystem.${bodyName}=${d.langZh}`);
    else if (type === "planet") zh.push(`planet.${bodyName}=${d.langZh}`);
    else if (type === "moon" || type === "asteroid") zh.push(`moon.${bodyName}=${d.langZh}`);
    else zh.push(`${bodyName}=${d.langZh}`);
  }

  if (d.langEn) {
    if (type === "system") en.push(`solarsystem.${bodyName}=${d.langEn}`);
    else if (type === "planet") en.push(`planet.${bodyName}=${d.langEn}`);
    else if (type === "moon" || type === "asteroid") en.push(`moon.${bodyName}=${d.langEn}`);
    else en.push(`${bodyName}=${d.langEn}`);
  }

  if (type === "system" && d.stars.length > 0) {
    d.stars.forEach((star, index) => {
      if (!star.name) return;
      if (index === 0) {
        if (d.langZh) zh.push(`star.${star.name}=${d.langZh} 主恒星`);
        if (d.langEn) en.push(`star.${star.name}=${d.langEn} Primary Star`);
      } else {
        if (d.langZh) zh.push(`planet.${star.name}=${star.name} (恒星)`);
        if (d.langEn) en.push(`planet.${star.name}=${star.name} (Star)`);
      }
    });
  }

  return { zh, en };
}

export function buildExportEntries(entries: ProjectEntry[], globalData: { extraLangEntries: ExtraLangEntry[]; packDescription: string }): ZipEntry[] {
  const result: ZipEntry[] = [];
  const allZh: string[] = [];
  const allEn: string[] = [];

  for (const entry of entries) {
    const json = JSON.stringify(buildPreview(entry.type, entry.data), null, 2);
    result.push({ path: bodyFileName(entry.type, entry.data), content: json });

    const langs = langEntries(entry.type, entry.data);
    allZh.push(...langs.zh);
    allEn.push(...langs.en);
  }

  globalData.extraLangEntries.forEach(item => {
    if (item.key && item.zh) allZh.push(`${item.key}=${item.zh}`);
    if (item.key && item.en) allEn.push(`${item.key}=${item.en}`);
  });

  if (allZh.length > 0) {
    result.push({ path: "assets/starsources/lang/zh_cn.lang", content: allZh.join("\n") + "\n" });
  }
  if (allEn.length > 0) {
    result.push({ path: "assets/starsources/lang/en_us.lang", content: allEn.join("\n") + "\n" });
  }

  result.push({
    path: "pack.mcmeta",
    content: JSON.stringify({ 
      pack: { 
        pack_format: 3, 
        description: globalData.packDescription || "StarMaker Celestial Pack" 
      } 
    }, null, 2),
  });

  return result;
}

export function buildValidTexturePaths(entries: ProjectEntry[]): string[] {
  const paths: string[] = [];
  for (const entry of entries) {
    if (entry.type === "biome") continue;
    
    let sysName = "sol";
    if (entry.type === "moon" || entry.type === "asteroid") sysName = "moons";
    else if (entry.type === "planet") sysName = entry.data.parentSystem || "sol";
    else if (entry.type === "system") sysName = entry.data.name || "sol";
    
    paths.push(`assets/starsources/textures/gui/celestialbodies/${sysName}/${entry.data.name}.png`);
  }
  return paths;
}