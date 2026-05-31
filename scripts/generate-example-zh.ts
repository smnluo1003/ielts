import fs from "fs";
import path from "path";
import { translate } from "@vitalets/google-translate-api";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import { flattenStageWords } from "../lib/vocabulary-builder";

const OUT_PATH = path.join(process.cwd(), "data", "example-zh.json");
const DEFAULT_BATCH = 50;
const DELAY_MS = 1200;
const MAX_RETRIES = 4;

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseArgs() {
  const args = process.argv.slice(2);
  let limit = DEFAULT_BATCH;
  let statusOnly = false;

  for (const arg of args) {
    if (arg === "--status") statusOnly = true;
    else if (arg.startsWith("--limit=")) {
      limit = Math.max(0, parseInt(arg.split("=")[1], 10) || DEFAULT_BATCH);
    } else if (arg === "--all") {
      limit = Number.MAX_SAFE_INTEGER;
    }
  }

  return { limit, statusOnly };
}

function loadMap(): Record<string, string> {
  if (!fs.existsSync(OUT_PATH)) return {};
  return JSON.parse(fs.readFileSync(OUT_PATH, "utf8")) as Record<string, string>;
}

function saveMap(map: Record<string, string>) {
  fs.writeFileSync(OUT_PATH, JSON.stringify(map, null, 2));
}

function collectExamples(): string[] {
  const set = new Set<string>();
  for (const stage of IELTS_VOCABULARY_STAGES) {
    for (const word of flattenStageWords(stage)) {
      if (word.example?.trim()) set.add(word.example.trim());
    }
  }
  return [...set].sort();
}

function printStatus(examples: string[], map: Record<string, string>) {
  const done = examples.filter((ex) => map[ex]).length;
  const pending = examples.length - done;
  console.log(`例句译文：已完成 ${done}/${examples.length}，待翻译 ${pending}`);
  if (pending > 0) {
    const next = examples.filter((ex) => !map[ex]).slice(0, 3);
    console.log("下一批示例：");
    next.forEach((ex) => console.log(`  - ${ex.slice(0, 72)}${ex.length > 72 ? "…" : ""}`));
  }
}

async function translateViaGoogle(text: string): Promise<string | null> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const { text: translated } = await translate(text, { to: "zh-CN" });
      const result = translated?.trim();
      if (result) return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`  重试 ${attempt}/${MAX_RETRIES}: ${msg.slice(0, 80)}`);
      if (attempt < MAX_RETRIES) await sleep(3000 * attempt);
    }
  }
  return null;
}

async function main() {
  const { limit, statusOnly } = parseArgs();
  const examples = collectExamples();
  const map = loadMap();

  if (statusOnly) {
    printStatus(examples, map);
    return;
  }

  const pending = examples.filter((ex) => !map[ex]);
  printStatus(examples, map);

  if (pending.length === 0) {
    console.log("全部例句已有译文，无需翻译。");
    return;
  }

  const batch = pending.slice(0, limit);
  console.log(`\n本批翻译 ${batch.length} 条（limit=${limit === Number.MAX_SAFE_INTEGER ? "all" : limit}）\n`);

  let added = 0;
  let failed = 0;
  let consecutiveFailures = 0;

  for (let i = 0; i < batch.length; i++) {
    const example = batch[i];
    const translated = await translateViaGoogle(example);

    if (translated) {
      map[example] = translated;
      saveMap(map);
      added++;
      consecutiveFailures = 0;
      console.log(`[${i + 1}/${batch.length}] OK`);
    } else {
      failed++;
      consecutiveFailures++;
      console.warn(`[${i + 1}/${batch.length}] 跳过: ${example.slice(0, 60)}…`);

      if (consecutiveFailures >= 5) {
        console.warn("连续 5 次失败，本批提前结束。请稍后再运行下一批。");
        break;
      }
    }

    if (i < batch.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  console.log(`\n本批完成：成功 ${added}，失败 ${failed}`);
  printStatus(examples, map);

  if (pending.length - added > 0) {
    console.log(`\n继续翻译请运行：npm run generate:example-zh`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
