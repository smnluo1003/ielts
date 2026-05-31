import { ModuleType, Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export async function ensureUserProgress(userId: string) {
  for (const module of Object.values(ModuleType)) {
    await prisma.userProgress.upsert({
      where: { userId_module: { userId, module } },
      create: { userId, module, currentLevel: 1, lessonsCompleted: 0 },
      update: {},
    });
  }
}

export async function getUserProgressMap(userId: string) {
  await ensureUserProgress(userId);
  const rows = await prisma.userProgress.findMany({ where: { userId } });
  return Object.fromEntries(rows.map((r) => [r.module, r])) as Record<
    ModuleType,
    (typeof rows)[0]
  >;
}

export async function markLessonComplete(
  userId: string,
  module: ModuleType,
  stageLevel: number,
  lessonOrder: number,
  lessonCount: number
) {
  const progress = await prisma.userProgress.findUnique({
    where: { userId_module: { userId, module } },
  });
  if (!progress || progress.currentLevel !== stageLevel) return;

  const next = Math.min(
    Math.max(progress.lessonsCompleted, lessonOrder),
    lessonCount
  );
  await prisma.userProgress.update({
    where: { userId_module: { userId, module } },
    data: { lessonsCompleted: next },
  });
}

export async function submitTestResult(
  userId: string,
  module: ModuleType,
  level: number,
  score: number,
  passScore: number
) {
  const passed = score >= passScore;

  await prisma.testResult.create({
    data: { userId, module, level, score, passed },
  });

  if (passed) {
    const progress = await prisma.userProgress.findUnique({
      where: { userId_module: { userId, module } },
    });
    if (progress && progress.currentLevel === level) {
      const maxLevel = await prisma.stage.aggregate({
        where: { module },
        _max: { level: true },
      });
      const max = maxLevel._max.level ?? level;
      const nextLevel = level >= max ? max + 1 : level + 1;
      await prisma.userProgress.update({
        where: { userId_module: { userId, module } },
        data: {
          currentLevel: nextLevel,
          lessonsCompleted: 0,
        },
      });
    }
  }

  return { passed, score };
}

export type StageWithRelations = Prisma.StageGetPayload<{
  include: { lessons: true; questions: true };
}>;
