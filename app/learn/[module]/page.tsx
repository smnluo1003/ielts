import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { prisma } from "@/lib/prisma";
import { getUserProgressMap } from "@/lib/progress";
import { MODULE_META, parseModule } from "@/lib/modules";
import { TOTAL_VOCAB_COUNT } from "@/data/ielts-vocabulary";

export default async function ModulePage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { module: moduleParam } = await params;
  const module = parseModule(moduleParam);
  if (!module) notFound();

  const meta = MODULE_META[module];
  const stages = await prisma.stage.findMany({
    where: { module },
    orderBy: { level: "asc" },
    include: {
      _count: {
        select: {
          lessons: true,
          questions: true,
          vocabWords: true,
          dictationSentences: true,
        },
      },
    },
  });

  const progressMap = await getUserProgressMap(session.id);
  const current = progressMap[module];

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <Link href="/dashboard" style={{ fontSize: "0.9rem" }}>
          ← 返回首页
        </Link>
        <h1 style={{ marginTop: "1rem" }}>
          {meta.icon} {meta.labelZh}
        </h1>
        <p style={{ color: "var(--muted)" }}>{meta.description}</p>
        <p style={{ marginTop: "0.75rem" }}>
          当前进度：阶段 <strong>{current.currentLevel}</strong>
          {current.lessonsCompleted > 0 && (
            <> · 本阶段已学 {current.lessonsCompleted} 课</>
          )}
        </p>

        {module === "LISTENING" && (
          <div
            className="card"
            style={{
              marginTop: "1rem",
              borderColor: "var(--accent)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div>
              <h2 style={{ fontSize: "1rem" }}>🎧 词汇听写</h2>
              <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                32 阶段 · 每阶段 32 句 · 与词汇模块一一对应
              </p>
            </div>
          </div>
        )}

        {module === "VOCABULARY" && (
          <div
            className="card"
            style={{
              marginTop: "1rem",
              borderColor: "var(--accent)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div>
              <h2 style={{ fontSize: "1rem" }}>📇 词汇闪卡</h2>
              <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                {TOTAL_VOCAB_COUNT} 词按阶段背诵 · 标记掌握程度
              </p>
            </div>
            <Link href="/learn/vocabulary/wordlist" className="btn btn-secondary">
              完整词汇表
            </Link>
            <Link href="/learn/vocabulary/flashcards" className="btn btn-primary">
              打开闪卡
            </Link>
          </div>
        )}

        <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {stages.map((stage) => {
            const unlocked = stage.level <= current.currentLevel;
            const completed = stage.level < current.currentLevel;
            const isCurrent = stage.level === current.currentLevel;

            return (
              <div
                key={stage.id}
                className="card"
                style={{
                  opacity: unlocked ? 1 : 0.5,
                  borderColor: isCurrent ? "var(--accent)" : undefined,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                  <div>
                    <span className="badge badge-muted">阶段 {stage.level}</span>
                    <h2 style={{ marginTop: "0.5rem", fontSize: "1.1rem" }}>
                      {stage.title}
                    </h2>
                    <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.25rem" }}>
                      {stage.description}
                    </p>
                    <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>
                      {stage._count.lessons} 课
                      {stage._count.vocabWords > 0 &&
                        ` · ${stage._count.vocabWords} 词`}
                      {stage._count.dictationSentences > 0 &&
                        ` · ${stage._count.dictationSentences} 句听写`}
                      {stage._count.questions > 0 &&
                        ` · ${stage._count.questions} 题自测`}
                      {" · 及格 "}
                      {stage.passScore}%
                    </p>
                  </div>
                  <div>
                    {completed && (
                      <span className="badge badge-success">已完成</span>
                    )}
                    {isCurrent && !completed && (
                      <span className="badge" style={{ background: "rgba(61,156,245,0.15)", color: "var(--accent)" }}>
                        进行中
                      </span>
                    )}
                    {!unlocked && (
                      <span className="badge badge-muted">未解锁</span>
                    )}
                  </div>
                </div>
                {unlocked && (
                  <div style={{ marginTop: "1rem", display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                    <Link
                      href={`/learn/${moduleParam}/${stage.level}`}
                      className="btn btn-primary"
                    >
                      {completed ? "复习" : isCurrent ? "继续学习" : "进入"}
                    </Link>
                    {module === "VOCABULARY" && stage._count.vocabWords > 0 && (
                      <Link
                        href={`/learn/vocabulary/flashcards?level=${stage.level}`}
                        className="btn btn-secondary"
                      >
                        闪卡 ({stage._count.vocabWords})
                      </Link>
                    )}
                    {module === "LISTENING" && stage._count.dictationSentences > 0 && (
                      <Link
                        href={`/learn/listening/${stage.level}/dictation`}
                        className="btn btn-secondary"
                      >
                        听写 ({stage._count.dictationSentences})
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
