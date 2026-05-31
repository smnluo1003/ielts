import type { VocabEntry, VocabStageData } from "@/data/vocab-types";
import { getExampleZhOrFallback } from "@/lib/example-zh";

export type BuiltQuestion = {
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickDistractors(
  correct: VocabEntry,
  pool: VocabEntry[],
  count: number
): string[] {
  const others = pool.filter((w) => w.word !== correct.word);
  const shuffled = shuffle(others);
  return shuffled.slice(0, count).map((w) => w.meaningZh);
}

export function formatLessonBody(words: VocabEntry[]): string {
  return words
    .map((w) => {
      const exampleZh = getExampleZhOrFallback(w.example, w.meaningZh);
      return (
        `【${w.word}】${w.pos} ${w.phonetic ?? ""}\n` +
        `释义：${w.meaningZh}${w.meaningEn ? ` (${w.meaningEn})` : ""}\n` +
        (w.collocations ? `搭配：${w.collocations}\n` : "") +
        `例句：${w.example}` +
        (exampleZh ? `\n译文：${exampleZh}` : "")
      );
    })
    .join("\n\n");
}

export function buildQuestions(
  stageWords: VocabEntry[],
  count = 10
): BuiltQuestion[] {
  const pool = stageWords;
  const selected = shuffle(pool).slice(0, Math.min(count, pool.length));
  const questions: BuiltQuestion[] = [];

  for (const word of selected) {
    const type = Math.floor(Math.random() * 3);
    if (type === 0) {
      const distractors = pickDistractors(word, pool, 3);
      const options = shuffle([word.meaningZh, ...distractors]);
      questions.push({
        prompt: `"${word.word}" 的中文意思是？`,
        options,
        correctAnswer: word.meaningZh,
        explanation: `${word.word}：${word.meaningZh}`,
      });
    } else if (type === 1) {
      const blanked = word.example.replace(
        new RegExp(word.word, "gi"),
        "______"
      );
      const distractors = shuffle(pool.filter((w) => w.word !== word.word))
        .slice(0, 3)
        .map((w) => w.word);
      const options = shuffle([word.word, ...distractors]);
      questions.push({
        prompt: `选词填空：${blanked}`,
        options,
        correctAnswer: word.word,
        explanation: `完整例句：${word.example}`,
      });
    } else {
      const distractors = pickDistractors(word, pool, 3);
      const options = shuffle([word.word, ...shuffle(pool.filter((w) => w.word !== word.word)).slice(0, 3).map((w) => w.word)]);
      questions.push({
        prompt: `哪个英文单词表示「${word.meaningZh}」？`,
        options,
        correctAnswer: word.word,
        explanation: `${word.word} = ${word.meaningZh}`,
      });
    }
  }

  return questions;
}

export function flattenStageWords(stage: VocabStageData): VocabEntry[] {
  return stage.lessonGroups.flatMap((g) => g.words);
}

/** Deterministic question set for seeding (stable across runs) */
export function buildSeedQuestions(stageWords: VocabEntry[]): BuiltQuestion[] {
  const questions: BuiltQuestion[] = [];
  const sorted = [...stageWords].sort((a, b) => a.word.localeCompare(b.word));

  for (let i = 0; i < sorted.length && questions.length < 10; i++) {
    const word = sorted[i];
    const distractors = sorted
      .filter((w) => w.word !== word.word)
      .slice((i * 3) % Math.max(1, sorted.length - 1), (i * 3) % Math.max(1, sorted.length - 1) + 3)
      .map((w) => w.meaningZh);
    while (distractors.length < 3) {
      distractors.push("（干扰项）");
    }
    const opts = [...new Set([word.meaningZh, ...distractors])];
    while (opts.length < 4) {
      opts.push(`（选项 ${opts.length}）`);
    }
    questions.push({
      prompt: `"${word.word}" 的中文意思是？`,
      options: opts.slice(0, 4),
      correctAnswer: word.meaningZh,
      explanation: `${word.word}：${word.meaningZh}。例：${word.example}`,
    });
  }

  return questions.slice(0, 10);
}
