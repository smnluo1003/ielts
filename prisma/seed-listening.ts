import { ModuleType, PrismaClient } from "@prisma/client";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import { flattenStageWords } from "../lib/vocabulary-builder";
import { dictationAudioSlug } from "../lib/dictation-audio";
import { getExampleZhOrFallback } from "../lib/example-zh";

function buildDictationFromExample(
  word: string,
  meaningZh: string,
  example: string,
  order: number
) {
  let sentence = example.trim();
  const exampleZh = getExampleZhOrFallback(example, meaningZh);
  if (!/[.!?]$/.test(sentence)) sentence += ".";

  const focus = word.trim();
  const hintZh = `听写完整英文句子（含 ${focus}）· 词义：${meaningZh}`;

  let explanation = `关键词：${focus}（${meaningZh}）`;
  if (focus.includes(" ")) {
    explanation += " · 注意词组拼写与空格";
  }
  if (/tion$|sion$|ity$|ment$/.test(focus.split(" ").pop() ?? "")) {
    explanation += " · 注意后缀拼写";
  }

  return {
    order,
    sentence,
    exampleZh,
    hintZh,
    focusWord: focus,
    audioSlug: dictationAudioSlug(0, order), // placeholder, fixed below
    explanation,
  };
}

export async function seedListeningModule(prisma: PrismaClient) {
  const module: ModuleType = "LISTENING";
  await prisma.stage.deleteMany({ where: { module } });

  let totalSentences = 0;

  for (const vocabStage of IELTS_VOCABULARY_STAGES) {
    const words = flattenStageWords(vocabStage);
    const dictationItems = words.slice(0, 32).map((w, i) => {
      const item = buildDictationFromExample(
        w.word,
        w.meaningZh,
        w.example,
        i + 1
      );
      return {
        ...item,
        audioSlug: dictationAudioSlug(vocabStage.level, i + 1),
      };
    });

    totalSentences += dictationItems.length;

    await prisma.stage.create({
      data: {
        module,
        level: vocabStage.level,
        title: vocabStage.title,
        description: `与词汇阶段 ${vocabStage.level} 对应 · ${dictationItems.length} 句听写`,
        content: `播放音频，听写完整句子。本组句子覆盖「${vocabStage.title}」中的核心词汇。`,
        passScore: vocabStage.passScore,
        lessons: {
          create: [
            {
              order: 1,
              title: "听写技巧",
              body:
                "1. 先听整句，再分段听写\n" +
                "2. 注意英式拼写与单复数\n" +
                "3. 词组需保留空格（如 level off）\n" +
                "4. 提交后查看逐词错误解析",
              example: dictationItems[0]?.sentence ?? null,
            },
          ],
        },
        questions: {
          create: [],
        },
        dictationSentences: {
          create: dictationItems,
        },
      },
    });
  }

  return { stages: IELTS_VOCABULARY_STAGES.length, totalSentences };
}
