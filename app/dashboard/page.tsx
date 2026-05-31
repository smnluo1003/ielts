import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Header } from "@/components/Header";
import { prisma } from "@/lib/prisma";
import { getUserProgressMap } from "@/lib/progress";
import { MODULE_META, MODULES } from "@/lib/modules";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const progressMap = await getUserProgressMap(session.id);
  const maxLevels = await prisma.stage.groupBy({
    by: ["module"],
    _max: { level: true },
  });
  const maxByModule = Object.fromEntries(
    maxLevels.map((s) => [s.module, s._max.level ?? 1])
  );

  const recentTests = await prisma.testResult.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <>
      <Header userName={session.name} />
      <main className="container">
        <h1>学习中心</h1>
        <p style={{ color: "var(--muted)", marginTop: "0.5rem" }}>
          完成课程 → 自测 → 达到及格线自动进入下一阶段
        </p>

        <div className="grid-modules">
          {MODULES.map((module) => {
            const meta = MODULE_META[module];
            const p = progressMap[module];
            const max = maxByModule[module] ?? 3;
            const percent = Math.min(
              100,
              Math.round(((p.currentLevel - 1) / max) * 100)
            );

            return (
              <Link
                key={module}
                href={`/learn/${module.toLowerCase()}`}
                className="card module-card"
                style={{ textDecoration: "none", color: "inherit" }}
              >
                <div style={{ fontSize: "2rem" }}>{meta.icon}</div>
                <h2 style={{ marginTop: "0.5rem" }}>
                  {meta.labelZh} · {meta.label}
                </h2>
                <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.35rem" }}>
                  {meta.description}
                </p>
                <div style={{ marginTop: "1rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <span className="badge badge-muted">
                    阶段 {p.currentLevel} / {max}
                  </span>
                  {p.currentLevel > max ? (
                    <span className="badge badge-success">已完成</span>
                  ) : null}
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>

        {recentTests.length > 0 && (
          <section style={{ marginTop: "2.5rem" }}>
            <h2 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>
              最近自测
            </h2>
            <div className="card">
              <ul style={{ listStyle: "none" }}>
                {recentTests.map((t) => (
                  <li
                    key={t.id}
                    style={{
                      padding: "0.5rem 0",
                      borderBottom: "1px solid var(--border)",
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.9rem",
                    }}
                  >
                    <span>
                      {MODULE_META[t.module].labelZh} · 阶段 {t.level}
                    </span>
                    <span>
                      {t.score} 分{" "}
                      <span
                        className={
                          t.passed ? "badge badge-success" : "badge badge-muted"
                        }
                      >
                        {t.passed ? "晋级" : "未达标"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
