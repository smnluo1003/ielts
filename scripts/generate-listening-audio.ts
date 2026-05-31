import fs from "fs";
import path from "path";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import { flattenStageWords } from "../lib/vocabulary-builder";
import { dictationAudioSlug } from "../lib/dictation-audio";

const OUT_DIR = path.join(process.cwd(), "public", "audio", "dictation");
const VOICE = "en-GB-SoniaNeural";
const CONCURRENCY = 4;

type SentenceJob = { slug: string; text: string };

function collectSentences(): SentenceJob[] {
  const jobs: SentenceJob[] = [];

  for (const stage of IELTS_VOCABULARY_STAGES) {
    const words = flattenStageWords(stage).slice(0, 32);
    words.forEach((w, i) => {
      let sentence = (w.example ?? w.word).trim();
      if (!/[.!?]$/.test(sentence)) sentence += ".";
      jobs.push({
        slug: dictationAudioSlug(stage.level, i + 1),
        text: sentence,
      });
    });
  }

  return jobs;
}

async function synthesize(text: string, filePath: string, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = await tts.toStream(text);
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.from(chunk));
      }
      fs.writeFileSync(filePath, Buffer.concat(chunks));
      return;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

async function runPool(jobs: SentenceJob[]) {
  let index = 0;
  let done = 0;
  let skipped = 0;
  let failed = 0;

  async function worker() {
    while (index < jobs.length) {
      const i = index++;
      const { slug, text } = jobs[i];
      const filePath = path.join(OUT_DIR, `${slug}.mp3`);

      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 500) {
        skipped++;
        done++;
        continue;
      }

      try {
        await synthesize(text, filePath);
        done++;
        if (done % 50 === 0 || done === jobs.length) {
          console.log(`Progress: ${done}/${jobs.length}`);
        }
      } catch (err) {
        failed++;
        console.error(`Failed: ${slug}`, err);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  return { total: jobs.length, skipped, failed };
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const jobs = collectSentences();
  console.log(`Generating ${jobs.length} dictation files → ${OUT_DIR}`);
  const result = await runPool(jobs);
  console.log(
    `Done. total=${result.total} skipped=${result.skipped} failed=${result.failed}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
