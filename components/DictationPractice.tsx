"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type SentenceItem = {
  id: string;
  order: number;
  focusWord: string | null;
  audioUrl: string;
};

type WordDiff = {
  index: number;
  expected: string;
  actual: string | null;
  status: "correct" | "wrong" | "missing" | "extra";
  tip?: string;
};

type ResultItem = {
  sentenceId: string;
  order: number;
  expected: string;
  actual: string;
  score: number;
  isExact: boolean;
  feedback: string;
  wordDiffs: WordDiff[];
  hintZh?: string | null;
  focusWord?: string | null;
  explanation?: string | null;
  exampleZh?: string | null;
};

type DictationPracticeProps = {
  level: number;
  modulePath: string;
};

function PlayButton({ audioUrl, label }: { audioUrl: string; label: string }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  function handleClick() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    setPlaying(true);
    audio.onended = () => {
      setPlaying(false);
      audioRef.current = null;
    };
    audio.onerror = () => {
      setPlaying(false);
      audioRef.current = null;
    };
    audio.play().catch(() => setPlaying(false));
  }

  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={handleClick}
      aria-label={label}
    >
      {playing ? "🔊 播放中…" : "▶ 播放"}
    </button>
  );
}

function SentenceFeedback({ result }: { result: ResultItem }) {
  return (
    <div
      style={{
        marginTop: "0.75rem",
        padding: "0.75rem",
        borderRadius: "8px",
        background: "var(--bg)",
        border: `1px solid ${result.isExact ? "rgba(76,175,80,0.35)" : "rgba(229,115,115,0.35)"}`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
        <span
          className="badge"
          style={{
            background: result.isExact ? "rgba(76,175,80,0.15)" : "rgba(229,115,115,0.15)",
          }}
        >
          {result.score}% · {result.isExact ? "完全正确" : result.feedback || "有错误"}
        </span>
      </div>
      <p style={{ marginTop: "0.75rem", fontSize: "0.9rem" }}>
        <span style={{ color: "var(--muted)" }}>标准答案：</span>
        {result.expected}
      </p>
      {result.exampleZh && (
        <p style={{ marginTop: "0.35rem", fontSize: "0.9rem" }}>
          <span style={{ color: "var(--muted)" }}>例句译文：</span>
          {result.exampleZh}
        </p>
      )}
      {result.actual && !result.isExact && (
        <p style={{ marginTop: "0.35rem", fontSize: "0.9rem" }}>
          <span style={{ color: "var(--muted)" }}>你的听写：</span>
          {result.actual}
        </p>
      )}
      {!result.isExact && result.wordDiffs.filter((d) => d.status !== "correct").length > 0 && (
        <ul style={{ marginTop: "0.75rem", paddingLeft: "1.25rem", fontSize: "0.88rem" }}>
          {result.wordDiffs
            .filter((d) => d.status !== "correct")
            .map((d) => (
              <li key={d.index} style={{ marginTop: "0.25rem", color: "var(--muted)" }}>
                {d.tip ?? `第 ${d.index} 词错误`}
              </li>
            ))}
        </ul>
      )}
      {result.explanation && (
        <p style={{ marginTop: "0.75rem", fontSize: "0.85rem", color: "var(--accent)" }}>
          💡 {result.explanation}
        </p>
      )}
    </div>
  );
}

export function DictationPractice({ level, modulePath }: DictationPracticeProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [passScore, setPassScore] = useState(70);
  const [canSubmit, setCanSubmit] = useState(false);
  const [sentences, setSentences] = useState<SentenceItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checkedResults, setCheckedResults] = useState<Record<string, ResultItem>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [finalizing, setFinalizing] = useState(false);
  const [finalized, setFinalized] = useState(false);
  const [overallScore, setOverallScore] = useState(0);
  const [passed, setPassed] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [newLevel, setNewLevel] = useState(level);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/listening/dictation/${level}`);
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "加载失败");
      return;
    }
    setTitle(data.stage.title);
    setPassScore(data.stage.passScore);
    setCanSubmit(data.canSubmit);
    setSentences(data.sentences);
    setAnswers({});
    setCheckedResults({});
    setFinalized(false);
  }, [level]);

  useEffect(() => {
    load();
  }, [load]);

  function setAnswer(id: string, text: string) {
    setAnswers((prev) => ({ ...prev, [id]: text }));
    setCheckedResults((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  async function handleCheck(sentenceId: string) {
    const text = (answers[sentenceId] ?? "").trim();
    if (!text || checkingId || !canSubmit) return;

    setCheckingId(sentenceId);
    setError(null);
    const res = await fetch("/api/listening/dictation/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, sentenceId, text: answers[sentenceId] ?? "" }),
    });
    const data = await res.json();
    setCheckingId(null);

    if (!res.ok) {
      setError(data.error ?? "批改失败");
      return;
    }

    setCheckedResults((prev) => ({
      ...prev,
      [sentenceId]: data.result,
    }));
  }

  async function handleFinalize() {
    if (finalizing || !canSubmit) return;
    const unchecked = sentences.filter((s) => !checkedResults[s.id]);
    if (unchecked.length > 0) {
      setError(`还有 ${unchecked.length} 句未批改，请先逐句点击「批改本句」`);
      return;
    }

    setFinalizing(true);
    setError(null);
    const res = await fetch("/api/listening/dictation/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        level,
        answers: sentences.map((s) => ({
          sentenceId: s.id,
          text: answers[s.id] ?? "",
        })),
      }),
    });
    const data = await res.json();
    setFinalizing(false);

    if (!res.ok) {
      setError(data.error ?? "提交失败");
      return;
    }

    setFinalized(true);
    setOverallScore(data.score);
    setPassed(data.passed);
    setAdvanced(data.advanced);
    setNewLevel(data.newLevel);
    router.refresh();
  }

  const checkedCount = Object.keys(checkedResults).length;
  const currentAverage =
    checkedCount === 0
      ? 0
      : Math.round(
          Object.values(checkedResults).reduce((sum, r) => sum + r.score, 0) /
            checkedCount
        );

  if (loading) {
    return <p style={{ color: "var(--muted)" }}>加载听写内容…</p>;
  }

  if (error && sentences.length === 0) {
    return (
      <div className="card">
        <p style={{ color: "var(--danger, #e57373)" }}>{error}</p>
        <Link href={`/learn/${modulePath}`} className="btn btn-secondary" style={{ marginTop: "1rem" }}>
          返回模块
        </Link>
      </div>
    );
  }

  if (finalized) {
    return (
      <div>
        <div className="card" style={{ borderColor: passed ? "var(--success, #4caf50)" : undefined }}>
          <h2>本阶段听写完成</h2>
          <p style={{ marginTop: "0.75rem", fontSize: "1.25rem" }}>
            总分：<strong>{overallScore}%</strong>
            <span style={{ color: "var(--muted)", fontSize: "0.95rem", marginLeft: "0.75rem" }}>
              及格线 {passScore}%
            </span>
          </p>
          {passed ? (
            <p style={{ marginTop: "0.5rem", color: "var(--success, #81c784)" }}>
              {advanced ? `恭喜晋级！已进入阶段 ${newLevel}` : "本阶段听写已通过"}
            </p>
          ) : (
            <p style={{ marginTop: "0.5rem", color: "var(--muted)" }}>
              未达到及格线，可修改答案后重新批改，再提交本阶段
            </p>
          )}
        </div>

        <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          {!passed && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setFinalized(false)}
            >
              继续练习
            </button>
          )}
          {advanced && (
            <Link href={`/learn/${modulePath}/${newLevel}/dictation`} className="btn btn-primary">
              下一阶段听写 →
            </Link>
          )}
          <Link href={`/learn/${modulePath}`} className="btn btn-secondary">
            返回模块
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p style={{ color: "var(--muted)" }}>
        {title} · 共 {sentences.length} 句 · 播放后听写，可随时批改单句
      </p>

      {canSubmit && checkedCount > 0 && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <p style={{ fontSize: "0.9rem" }}>
            已批改 <strong>{checkedCount}</strong> / {sentences.length} 句
            {checkedCount > 0 && (
              <>
                {" · 当前均分 "}
                <strong>{currentAverage}%</strong>
              </>
            )}
          </p>
        </div>
      )}

      {!canSubmit && (
        <div className="card" style={{ marginTop: "1rem", borderColor: "var(--accent)" }}>
          <p>请先阅读本阶段「听写技巧」后再开始练习。</p>
          <Link href={`/learn/${modulePath}/${level}`} className="btn btn-primary" style={{ marginTop: "0.75rem" }}>
            前往学习页
          </Link>
        </div>
      )}

      {error && (
        <p style={{ color: "var(--danger, #e57373)", marginTop: "0.75rem" }}>{error}</p>
      )}

      <div style={{ marginTop: "1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {sentences.map((s) => {
          const result = checkedResults[s.id];
          const isChecking = checkingId === s.id;

          return (
            <div
              key={s.id}
              className="card"
              style={{
                borderColor: result
                  ? result.isExact
                    ? "rgba(76,175,80,0.35)"
                    : "rgba(229,115,115,0.25)"
                  : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                <span className="badge badge-muted">#{s.order}</span>
                <PlayButton audioUrl={s.audioUrl} label={`播放第 ${s.order} 句`} />
                {s.focusWord && (
                  <span style={{ fontSize: "0.85rem", color: "var(--muted)" }}>
                    关键词：{s.focusWord}
                  </span>
                )}
                {result && (
                  <span
                    className="badge"
                    style={{
                      background: result.isExact ? "rgba(76,175,80,0.15)" : "rgba(229,115,115,0.15)",
                    }}
                  >
                    {result.score}%
                  </span>
                )}
              </div>
              {!result && (
                <p style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: "0.5rem" }}>
                  播放音频，听写完整英文句子
                </p>
              )}
              <textarea
                className="input"
                rows={2}
                placeholder="在此输入听写内容…"
                value={answers[s.id] ?? ""}
                onChange={(e) => setAnswer(s.id, e.target.value)}
                style={{ marginTop: "0.75rem", width: "100%", resize: "vertical" }}
                disabled={!canSubmit}
              />
              <div style={{ marginTop: "0.75rem" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => handleCheck(s.id)}
                  disabled={!canSubmit || isChecking || !(answers[s.id] ?? "").trim()}
                >
                  {isChecking ? "批改中…" : result ? "重新批改" : "批改本句"}
                </button>
              </div>
              {result && <SentenceFeedback result={result} />}
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <p style={{ fontSize: "0.9rem" }}>
          每句听写后可立即「批改本句」查看解析 · 全部 {sentences.length} 句批改完成后可提交本阶段（及格 {passScore}%）
        </p>
        <button
          type="button"
          className="btn btn-primary"
          style={{ marginTop: "0.75rem" }}
          onClick={handleFinalize}
          disabled={!canSubmit || finalizing || checkedCount < sentences.length}
        >
          {finalizing ? "提交中…" : `完成本阶段（${checkedCount}/${sentences.length}）`}
        </button>
      </div>
    </div>
  );
}
