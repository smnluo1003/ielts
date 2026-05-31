import fs from "fs";
import path from "path";

const MAP_PATH = path.join(process.cwd(), "data", "example-zh.json");

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function loadMap(): Record<string, string> {
  if (!fs.existsSync(MAP_PATH)) return {};
  return JSON.parse(fs.readFileSync(MAP_PATH, "utf8")) as Record<string, string>;
}

function saveMap(map: Record<string, string>) {
  fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2));
}

function importFile(filePath: string, map: Record<string, string>) {
  const content = fs.readFileSync(filePath, "utf8").trim();
  const lines = content.split(/\r?\n/);
  if (lines.length < 2) {
    console.warn(`Skip empty file: ${filePath}`);
    return 0;
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const enIdx = header.indexOf("example_en");
  const zhIdx = header.indexOf("example_zh");

  if (enIdx === -1 || zhIdx === -1) {
    throw new Error(`Invalid CSV header in ${filePath}, need example_en and example_zh columns`);
  }

  let added = 0;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = parseCsvLine(line);
    const exampleEn = cols[enIdx]?.trim();
    const exampleZh = cols[zhIdx]?.trim();
    if (!exampleEn || !exampleZh) continue;
    if (map[exampleEn] === exampleZh) continue;
    map[exampleEn] = exampleZh;
    added++;
  }
  return added;
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.log("用法:");
    console.log("  npm run import:example-zh -- data/translation-tables/example-zh-pending.csv");
    console.log("  npm run import:example-zh -- data/translation-tables/batches/");
    process.exit(1);
  }

  const target = path.resolve(arg);
  const map = loadMap();
  let totalAdded = 0;

  if (fs.statSync(target).isDirectory()) {
    const files = fs
      .readdirSync(target)
      .filter((f) => f.endsWith(".csv"))
      .sort();
    for (const file of files) {
      const added = importFile(path.join(target, file), map);
      console.log(`${file}: +${added}`);
      totalAdded += added;
    }
  } else {
    totalAdded = importFile(target, map);
    console.log(`Imported: +${totalAdded}`);
  }

  saveMap(map);
  console.log(`Saved ${Object.keys(map).length} entries → ${MAP_PATH}`);
}

main();
