import fs from "fs";
import path from "path";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import { flattenStageWords } from "../lib/vocabulary-builder";

const OUT_DIR = path.join(process.cwd(), "data", "translation-tables");
const MAP_PATH = path.join(process.cwd(), "data", "example-zh.json");
const BATCH_SIZE = 50;

type Row = {
  id: number;
  stage: number;
  word: string;
  pos: string;
  meaningZh: string;
  exampleEn: string;
  exampleZh: string;
};

function loadMap(): Record<string, string> {
  if (!fs.existsSync(MAP_PATH)) return {};
  return JSON.parse(fs.readFileSync(MAP_PATH, "utf8")) as Record<string, string>;
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toCsv(rows: Row[]): string {
  const header = "id,stage,word,pos,meaning_zh,example_en,example_zh";
  const lines = rows.map(
    (r) =>
      [
        r.id,
        r.stage,
        escapeCsv(r.word),
        escapeCsv(r.pos),
        escapeCsv(r.meaningZh),
        escapeCsv(r.exampleEn),
        escapeCsv(r.exampleZh),
      ].join(",")
  );
  return [header, ...lines].join("\n");
}

function toMarkdown(rows: Row[], title: string): string {
  const lines = [
    `# ${title}`,
    "",
    "请填写 **example_zh** 列（中文例句译文）。",
    "",
    "| id | stage | word | pos | meaning_zh | example_en | example_zh |",
    "| ---: | ---: | --- | --- | --- | --- | --- |",
  ];

  for (const r of rows) {
    const en = r.exampleEn.replace(/\|/g, "\\|");
    const zh = r.exampleZh.replace(/\|/g, "\\|");
    lines.push(
      `| ${r.id} | ${r.stage} | ${r.word} | ${r.pos} | ${r.meaningZh} | ${en} | ${zh} |`
    );
  }

  return lines.join("\n");
}

function collectRows(pendingOnly: boolean): Row[] {
  const map = loadMap();
  const rows: Row[] = [];
  let id = 1;

  for (const stage of IELTS_VOCABULARY_STAGES) {
    for (const word of flattenStageWords(stage)) {
      const exampleEn = word.example.trim();
      const existing = map[exampleEn] ?? "";
      if (pendingOnly && existing) continue;

      rows.push({
        id: id++,
        stage: stage.level,
        word: word.word,
        pos: word.pos,
        meaningZh: word.meaningZh,
        exampleEn,
        exampleZh: existing,
      });
    }
  }

  return rows;
}

function main() {
  const pendingOnly = !process.argv.includes("--all");
  const rows = collectRows(pendingOnly);

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const label = pendingOnly ? "pending" : "all";
  const csvPath = path.join(OUT_DIR, `example-zh-${label}.csv`);
  const mdPath = path.join(OUT_DIR, `example-zh-${label}.md`);
  const promptPath = path.join(OUT_DIR, `chatgpt-prompt-${label}.txt`);

  fs.writeFileSync(csvPath, toCsv(rows), "utf8");
  fs.writeFileSync(
    mdPath,
    toMarkdown(rows, pendingOnly ? "待翻译例句（521 条左右）" : "全部例句译文表"),
    "utf8"
  );

  // 分批 CSV，方便 ChatGPT 逐批处理
  const batchDir = path.join(OUT_DIR, "batches");
  fs.mkdirSync(batchDir, { recursive: true });

  const pendingRows = rows.filter((r) => !r.exampleZh);
  for (let i = 0; i < pendingRows.length; i += BATCH_SIZE) {
    const batch = pendingRows.slice(i, i + BATCH_SIZE);
    const batchNo = String(Math.floor(i / BATCH_SIZE) + 1).padStart(2, "0");
    fs.writeFileSync(
      path.join(batchDir, `batch-${batchNo}.csv`),
      toCsv(batch.map((r, idx) => ({ ...r, id: i + idx + 1 }))),
      "utf8"
    );
  }

  const prompt = `你是专业的英中翻译。下面是一张 CSV 表格，请为每一行填写 example_zh 列（英文例句 example_en 的中文译文）。

要求：
1. 只翻译 example_en 列的英文例句，不要改其他列
2. 译文自然、准确，适合雅思学习场景
3. 输出完整 CSV，保留表头：id,stage,word,pos,meaning_zh,example_en,example_zh
4. example_zh 列填中文，若字段含逗号请用双引号包裹
5. 不要省略任何一行

输入文件：example-zh-pending.csv 或 batches/batch-XX.csv
`;

  fs.writeFileSync(promptPath, prompt, "utf8");

  const map = loadMap();
  const allExamples = new Set<string>();
  for (const stage of IELTS_VOCABULARY_STAGES) {
    for (const word of flattenStageWords(stage)) {
      allExamples.add(word.example.trim());
    }
  }
  const done = [...allExamples].filter((ex) => map[ex]).length;

  console.log(`Exported ${rows.length} rows (${label})`);
  console.log(`  CSV:  ${csvPath}`);
  console.log(`  MD:   ${mdPath}`);
  console.log(`  分批: ${batchDir}/ (${Math.ceil(pendingRows.length / BATCH_SIZE)} 个文件，每批 ${BATCH_SIZE} 条)`);
  console.log(`  提示词: ${promptPath}`);
  console.log(`当前进度：已完成 ${done}/${allExamples.size} 条例句译文`);
}

main();
