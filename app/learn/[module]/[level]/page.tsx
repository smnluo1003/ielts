import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { prisma } from "@/lib/prisma";
import { parseModule } from "@/lib/modules";
import { getUserProgressMap } from "@/lib/progress";
import { LearnStage } from "@/components/LearnStage";

export default async function StageLearnPage({
  params,
}: {
  params: Promise<{ module: string; level: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { module: moduleParam, level: levelParam } = await params;
  const module = parseModule(moduleParam);
  const level = parseInt(levelParam, 10);
  if (!module || Number.isNaN(level)) notFound();

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap[module];

  if (level > current.currentLevel) {
    redirect(`/learn/${moduleParam}`);
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module, level } },
    include: {
      lessons: { orderBy: { order: "asc" } },
      questions: { orderBy: { order: "asc" }, select: { id: true, order: true } },
    },
  });

  if (!stage) notFound();

  const canTakeTest = current.lessonsCompleted >= stage.lessons.length;

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href={`/learn/${moduleParam}`} style={{ fontSize: "0.9rem" }}>
          ← 返回模块
        </Link>
        <h1 style={{ marginTop: "1rem" }}>
          阶段 {level}：{stage.title}
        </h1>
        <p style={{ color: "var(--muted)" }}>{stage.content}</p>

        <div style={{ marginTop: "1.5rem" }}>
          <LearnStage
            stage={{
              ...stage,
              module: stage.module,
            }}
            modulePath={moduleParam}
            lessonsCompleted={current.lessonsCompleted}
            canTakeTest={canTakeTest}
          />
        </div>
      </main>
    </>
  );
}
