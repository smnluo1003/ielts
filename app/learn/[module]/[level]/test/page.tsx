import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { prisma } from "@/lib/prisma";
import { parseModule } from "@/lib/modules";
import { getUserProgressMap } from "@/lib/progress";
import { TestForm } from "@/components/TestForm";

export default async function TestPage({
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

  if (level !== current.currentLevel) {
    redirect(`/learn/${moduleParam}/${level}`);
  }

  const stage = await prisma.stage.findUnique({
    where: { module_level: { module, level } },
    include: { questions: { orderBy: { order: "asc" } } },
  });

  if (!stage) notFound();

  const lessonCount = await prisma.lesson.count({
    where: { stageId: stage.id },
  });

  if (current.lessonsCompleted < lessonCount) {
    redirect(`/learn/${moduleParam}/${level}`);
  }

  if (module === "LISTENING") {
    redirect(`/learn/listening/${level}/dictation`);
  }

  const questions = stage.questions.map((q) => ({
    id: q.id,
    order: q.order,
    prompt: q.prompt,
    options: q.options ? (JSON.parse(q.options) as string[]) : null,
  }));

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href={`/learn/${moduleParam}/${level}`} style={{ fontSize: "0.9rem" }}>
          ← 返回学习
        </Link>
        <h1 style={{ marginTop: "1rem" }}>阶段 {level} 自测</h1>
        <p style={{ color: "var(--muted)" }}>{stage.title}</p>

        <div style={{ marginTop: "1.5rem" }}>
          <TestForm
            module={module}
            modulePath={moduleParam}
            level={level}
            passScore={stage.passScore}
            questions={questions}
          />
        </div>
      </main>
    </>
  );
}
