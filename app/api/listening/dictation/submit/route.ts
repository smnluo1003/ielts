import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { scoreDictationBatch } from "@/lib/dictation-score";
import { getUserProgressMap, submitTestResult } from "@/lib/progress";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { level, answers } = await request.json();
  const stageLevel = Number(level);

  if (!stageLevel || !Array.isArray(answers)) {
    return NextResponse.json({ error: "参数不完整" }, { status: 400 });
  }

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap.LISTENING;

  if (stageLevel !== current.currentLevel) {
    return NextResponse.json(
      { error: "只能提交当前阶段的听写" },
      { status: 403 }
    );
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module: "LISTENING", level: stageLevel } },
    include: {
      dictationSentences: { orderBy: { order: "asc" } },
      lessons: true,
    },
  });

  if (!stage) {
    return NextResponse.json({ error: "阶段不存在" }, { status: 404 });
  }

  if (current.lessonsCompleted < stage.lessons.length) {
    return NextResponse.json(
      { error: "请先阅读本阶段听写技巧" },
      { status: 403 }
    );
  }

  const answerMap = new Map<string, string>(
    answers.map((a: { sentenceId: string; text: string }) => [
      a.sentenceId,
      a.text ?? "",
    ])
  );

  const items = stage.dictationSentences.map((s) => ({
    sentenceId: s.id,
    expected: s.sentence,
    actual: answerMap.get(s.id) ?? "",
    order: s.order,
    hintZh: s.hintZh,
    focusWord: s.focusWord,
    explanation: s.explanation,
    exampleZh: s.exampleZh,
  }));

  const { score, results } = scoreDictationBatch(
    items.map(({ sentenceId, expected, actual }) => ({
      sentenceId,
      expected,
      actual,
    }))
  );

  const enriched = results.map((r) => {
    const meta = items.find((i) => i.sentenceId === r.sentenceId);
    return {
      ...r,
      order: meta?.order ?? 0,
      hintZh: meta?.hintZh,
      focusWord: meta?.focusWord,
      explanation: meta?.explanation,
    };
  });

  const { passed } = await submitTestResult(
    session.id,
    "LISTENING",
    stageLevel,
    score,
    stage.passScore
  );

  const updatedProgress = await getUserProgressMap(session.id);

  return NextResponse.json({
    score,
    passed,
    passScore: stage.passScore,
    total: stage.dictationSentences.length,
    results: enriched,
    advanced: passed
      ? updatedProgress.LISTENING.currentLevel > stageLevel
      : false,
    newLevel: updatedProgress.LISTENING.currentLevel,
  });
}
