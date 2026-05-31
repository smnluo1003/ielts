import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserProgressMap } from "@/lib/progress";
import { parseBreakdown } from "@/lib/word-breakdown";
import { audioUrlForWord } from "@/lib/audio-slug";
import { dictationAudioSlug, dictationAudioUrl } from "@/lib/dictation-audio";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const levelParam = searchParams.get("level");
  const filter = searchParams.get("filter") ?? "all";

  const progressMap = await getUserProgressMap(session.id);
  const vocabProgress = progressMap.VOCABULARY;

  const maxStage = await prisma.stage.findFirst({
    where: { module: "VOCABULARY" },
    orderBy: { level: "desc" },
    select: { level: true },
  });
  const maxLevel = maxStage?.level ?? 12;

  let levelFilter: number | undefined;
  if (levelParam === "all") {
    levelFilter = undefined;
  } else if (levelParam) {
    levelFilter = parseInt(levelParam, 10);
  }

  const unlockedMax = Math.min(vocabProgress.currentLevel, maxLevel);

  const stages = await prisma.stage.findMany({
    where: {
      module: "VOCABULARY",
      ...(levelFilter
        ? { level: levelFilter }
        : { level: { lte: unlockedMax } }),
    },
    orderBy: { level: "asc" },
    include: {
      vocabWords: { orderBy: { order: "asc" } },
    },
  });

  const wordIds = stages.flatMap((s) => s.vocabWords.map((w) => w.id));
  const reviews = await prisma.flashcardReview.findMany({
    where: { userId: session.id, vocabWordId: { in: wordIds } },
  });
  const reviewMap = Object.fromEntries(
    reviews.map((r) => [r.vocabWordId, r.status])
  );

  let cards = stages.flatMap((stage) =>
    stage.vocabWords.map((word) => ({
      id: word.id,
      word: word.word,
      phonetic: word.phonetic,
      partOfSpeech: word.partOfSpeech,
      meaningZh: word.meaningZh,
      meaningEn: word.meaningEn,
      example: word.example,
      exampleZh: word.exampleZh,
      collocations: word.collocations,
      audioUrl: word.audioSlug
        ? `/audio/vocab/${word.audioSlug}.mp3`
        : audioUrlForWord(word.word),
      exampleAudioUrl: word.example
        ? dictationAudioUrl(dictationAudioSlug(stage.level, word.order))
        : null,
      breakdown: parseBreakdown(word.breakdown),
      stageLevel: stage.level,
      stageTitle: stage.title,
      status: (reviewMap[word.id] as string) ?? "NEW",
    }))
  );

  if (filter === "learning") {
    cards = cards.filter((c) => c.status === "LEARNING");
  } else if (filter === "new") {
    cards = cards.filter((c) => c.status === "NEW");
  } else if (filter === "mastered") {
    cards = cards.filter((c) => c.status === "MASTERED");
  }

  const stats = {
    total: cards.length,
    new: cards.filter((c) => c.status === "NEW").length,
    learning: cards.filter((c) => c.status === "LEARNING").length,
    mastered: cards.filter((c) => c.status === "MASTERED").length,
  };

  return NextResponse.json({
    cards,
    stats,
    currentLevel: vocabProgress.currentLevel,
    maxLevel,
  });
}
