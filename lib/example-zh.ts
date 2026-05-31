import exampleZhMap from "@/data/example-zh.json";

const MAP = exampleZhMap as Record<string, string>;

/** 按英文例句查找中文译文 */
export function getExampleZh(example: string | null | undefined): string | null {
  if (!example) return null;
  const key = example.trim();
  if (MAP[key]) return MAP[key];

  const withoutPeriod = key.replace(/[.!?]+$/, "");
  if (MAP[withoutPeriod]) return MAP[withoutPeriod];

  const withPeriod = /[.!?]$/.test(key) ? key : `${key}.`;
  if (MAP[withPeriod]) return MAP[withPeriod];

  return null;
}

export function getExampleZhOrFallback(
  example: string | null | undefined,
  meaningZh?: string
): string | null {
  const translated = getExampleZh(example);
  if (translated) return translated;
  if (meaningZh && example) {
    return `（${meaningZh}）`;
  }
  return null;
}
