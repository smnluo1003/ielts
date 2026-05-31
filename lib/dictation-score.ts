/** 听写文本标准化与逐词比对打分 */

export type WordDiff = {
  index: number;
  expected: string;
  actual: string | null;
  status: "correct" | "wrong" | "missing" | "extra";
  tip?: string;
};

export type SentenceScore = {
  sentenceId: string;
  expected: string;
  actual: string;
  score: number;
  correct: number;
  total: number;
  isExact: boolean;
  wordDiffs: WordDiff[];
  feedback: string;
};

export function normalizeDictationText(text: string): string {
  return text
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/[.,!?;:]/g, (m) => m)
    .replace(/\s+([.,!?;:])/g, "$1");
}

export function tokenizeForCompare(text: string): string[] {
  return normalizeDictationText(text)
    .toLowerCase()
    .replace(/[^a-z0-9'\-\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function spellingTip(expected: string, actual: string): string | undefined {
  if (!actual) return "该词未听写";
  if (expected === actual) return undefined;
  if (expected.replace(/-/g, "") === actual.replace(/-/g, "")) {
    return "连字符有误";
  }
  if (Math.abs(expected.length - actual.length) <= 2) {
    return `拼写接近，应为 "${expected}"，你写了 "${actual}"`;
  }
  return `应为 "${expected}"，你写了 "${actual}"`;
}

export function compareSentence(expected: string, actual: string): Omit<SentenceScore, "sentenceId"> {
  const expTokens = tokenizeForCompare(expected);
  const actTokens = tokenizeForCompare(actual);
  const maxLen = Math.max(expTokens.length, actTokens.length);
  const wordDiffs: WordDiff[] = [];
  let correct = 0;

  for (let i = 0; i < maxLen; i++) {
    const e = expTokens[i] ?? null;
    const a = actTokens[i] ?? null;

    if (e && a && e === a) {
      correct++;
      wordDiffs.push({
        index: i + 1,
        expected: e,
        actual: a,
        status: "correct",
      });
    } else if (e && a) {
      wordDiffs.push({
        index: i + 1,
        expected: e,
        actual: a,
        status: "wrong",
        tip: spellingTip(e, a),
      });
    } else if (e && !a) {
      wordDiffs.push({
        index: i + 1,
        expected: e,
        actual: null,
        status: "missing",
        tip: `漏写 "${e}"`,
      });
    } else if (!e && a) {
      wordDiffs.push({
        index: i + 1,
        expected: "",
        actual: a,
        status: "extra",
        tip: `多写 "${a}"`,
      });
    }
  }

  const total = expTokens.length || 1;
  const score = Math.round((correct / total) * 100);
  const isExact =
    normalizeDictationText(expected).toLowerCase() ===
    normalizeDictationText(actual).toLowerCase();

  const wrongParts = wordDiffs.filter((d) => d.status !== "correct");
  let feedback = isExact ? "完全正确" : "";
  if (!isExact && wrongParts.length > 0) {
    feedback = wrongParts
      .slice(0, 3)
      .map((d) => d.tip ?? `第 ${d.index} 词错误`)
      .join("；");
    if (wrongParts.length > 3) feedback += "…";
  }

  return {
    expected,
    actual,
    score,
    correct,
    total,
    isExact,
    wordDiffs,
    feedback,
  };
}

export function scoreDictationBatch(
  items: { sentenceId: string; expected: string; actual: string }[]
): { score: number; results: SentenceScore[] } {
  const results = items.map((item) => ({
    sentenceId: item.sentenceId,
    ...compareSentence(item.expected, item.actual),
  }));
  const score =
    results.length === 0
      ? 0
      : Math.round(
          results.reduce((sum, r) => sum + r.score, 0) / results.length
        );
  return { score, results };
}
