import { ModuleType, PrismaClient } from "@prisma/client";
import { IELTS_VOCABULARY_STAGES } from "../data/ielts-vocabulary";
import {
  buildSeedQuestions,
  flattenStageWords,
  formatLessonBody,
} from "../lib/vocabulary-builder";
import { audioSlug } from "../lib/audio-slug";
import { buildWordBreakdown, breakdownToJson } from "../lib/word-breakdown";
import { getExampleZhOrFallback } from "../lib/example-zh";

export async function seedVocabularyModule(prisma: PrismaClient) {
  const module: ModuleType = "VOCABULARY";
  await prisma.stage.deleteMany({ where: { module } });

  let globalOrder = 0;

  for (const stageData of IELTS_VOCABULARY_STAGES) {
    const allWords = flattenStageWords(stageData);
    const questions = buildSeedQuestions(allWords);

    await prisma.stage.create({
      data: {
        module,
        level: stageData.level,
        title: stageData.title,
        description: stageData.description,
        content: `${stageData.content}（本阶段 ${allWords.length} 个核心词）`,
        passScore: stageData.passScore,
        lessons: {
          create: stageData.lessonGroups.map((group, i) => ({
            order: i + 1,
            title: group.title,
            body: formatLessonBody(group.words),
            example: group.words[0]?.example ?? null,
          })),
        },
        questions: {
          create: questions.map((q, i) => ({
            order: i + 1,
            prompt: q.prompt,
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer,
            explanation: q.explanation ?? null,
          })),
        },
        vocabWords: {
          create: allWords.map((word, i) => {
            globalOrder += 1;
            return {
              order: i + 1,
              word: word.word,
              phonetic: word.phonetic ?? null,
              partOfSpeech: word.pos,
              meaningZh: word.meaningZh,
              meaningEn: word.meaningEn ?? null,
              example: word.example,
              exampleZh: getExampleZhOrFallback(word.example, word.meaningZh),
              collocations: word.collocations ?? null,
              audioSlug: audioSlug(word.word),
              breakdown: breakdownToJson(
                buildWordBreakdown(word.word, word.meaningZh)
              ),
            };
          }),
        },
      },
    });
  }

  return { stages: IELTS_VOCABULARY_STAGES.length, globalOrder };
}
