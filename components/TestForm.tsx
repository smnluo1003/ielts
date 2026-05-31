"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Question = {
  id: string;
  order: number;
  prompt: string;
  options: string[] | null;
};

type TestFormProps = {
  module: string;
  modulePath: string;
  level: number;
  passScore: number;
  questions: Question[];
};

type Detail = {
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string | null;
  isCorrect: boolean;
};

type Result = {
  score: number;
  passed: boolean;
  passScore: number;
  correct: number;
  total: number;
  details: Detail[];
  advanced: boolean;
  newLevel: number;
};

export function TestForm({
  module,
  modulePath,
  level,
  passScore,
  questions,
}: TestFormProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  function setAnswer(questionId: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const missing = questions.filter((q) => !answers[q.id]?.trim());
    if (missing.length > 0) {
      setError(`还有 ${missing.length} 题未作答`);
      return;
    }

    setLoading(true);
    const res = await fetch("/api/tests/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module,
        level,
        answers: questions.map((q) => ({
          questionId: q.id,
          answer: answers[q.id],
        })),
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "提交失败");
      return;
    }

    setResult(data);
    router.refresh();
  }

  if (result) {
    return (
      <div>
        <div
          className={`alert ${result.passed ? "alert-success" : "alert-error"}`}
        >
          得分 {result.score} / 100（{result.correct}/{result.total} 题正确）
          {result.passed ? (
            <>
              {" "}
              · 已达及格线 {result.passScore}%
              {result.advanced && (
                <> · 已自动晋级至阶段 {result.newLevel}</>
              )}
            </>
          ) : (
            <> · 未达及格线，请复习后重试</>
          )}
        </div>

        <div className="card">
          <h2>答题解析</h2>
          {result.details.map((d, i) => (
            <div key={i} className="question-block">
              <p>
                <strong>Q{i + 1}.</strong> {d.prompt}
              </p>
              <p style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
                你的答案：{d.userAnswer || "—"}{" "}
                {d.isCorrect ? (
                  <span className="badge badge-success">正确</span>
                ) : (
                  <span className="badge" style={{ background: "rgba(248,113,113,0.15)", color: "var(--danger)" }}>
                    错误
                  </span>
                )}
              </p>
              {!d.isCorrect && (
                <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
                  参考答案：{d.correctAnswer}
                </p>
              )}
              {d.explanation && (
                <p style={{ color: "var(--accent)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                  {d.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        <div style={{ marginTop: "1rem", display: "flex", gap: "0.75rem" }}>
          <Link href={`/learn/${modulePath}`} className="btn btn-primary">
            返回模块
          </Link>
          {!result.passed && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              重新自测
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}

      <p style={{ color: "var(--muted)", marginBottom: "1.5rem" }}>
        共 {questions.length} 题 · 及格线 {passScore}%
      </p>

      {questions.map((q, i) => (
        <div key={q.id} className="card question-block" style={{ marginBottom: "1rem" }}>
          <p>
            <strong>{i + 1}.</strong> {q.prompt}
          </p>
          {q.options ? (
            <div className="options">
              {q.options.map((opt) => (
                <label key={opt} className="option">
                  <input
                    type="radio"
                    name={q.id}
                    value={opt}
                    checked={answers[q.id] === opt}
                    onChange={() => setAnswer(q.id, opt)}
                  />
                  {opt}
                </label>
              ))}
            </div>
          ) : (
            <input
              className="input"
              style={{ marginTop: "0.75rem" }}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswer(q.id, e.target.value)}
              placeholder="输入答案"
            />
          )}
        </div>
      ))}

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "批改中…" : "提交自测"}
      </button>
    </form>
  );
}
