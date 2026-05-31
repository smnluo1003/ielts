import fs from "fs";
import path from "path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import { audioSlug } from "../lib/audio-slug";

const OUT_DIR = path.join(process.cwd(), "public", "audio", "vocab");
const VOICE = "en-GB-SoniaNeural";
const CONCURRENCY = 6;

function collectWords(): string[] {
  const set = new Set<string>();
  for (const stage of IELTS_VOCABULARY_STAGES) {
    for (const group of stage.lessonGroups) {
      for (const w of group.words) {
        set.add(w.word.trim());
      }
    }
  }
  return [...set].sort();
}

async function synthesize(word: string, filePath: string) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = await tts.toStream(word);
  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.from(chunk));
  }
  fs.writeFileSync(filePath, Buffer.concat(chunks));
}

async function runPool(words: string[]) {
  let index = 0;
  let done = 0;
  let skipped = 0;
  let failed = 0;

  async function worker() {
    while (index < words.length) {
      const i = index++;
      const word = words[i];
      const slug = audioSlug(word);
      const filePath = path.join(OUT_DIR, `${slug}.mp3`);

      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 500) {
        skipped++;
        done++;
        continue;
      }

      try {
        await synthesize(word, filePath);
        done++;
        if (done % 50 === 0 || done === words.length) {
          console.log(`Progress: ${done}/${words.length}`);
        }
      } catch (err) {
        failed++;
        console.error(`Failed: ${word}`, err);
      }
    }
  }

  await Promise.all(
    Array.from({ length: CONCURRENCY }, () => worker())
  );

  return { total: words.length, skipped, failed };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const words = collectWords();
  console.log(`Generating ${words.length} pronunciation files → ${OUT_DIR}`);
  const result = await runPool(words);
  console.log(
    `Done. total=${result.total} skipped=${result.skipped} failed=${result.failed}`
  );
  if (result.failed > 0) {
    console.log("Re-run `npm run generate:audio` to retry missing files.");
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
