import type { VocabEntry, VocabLessonGroup, VocabStageData } from "./vocab-types";

export const w = (
  word: string,
  pos: string,
  meaningZh: string,
  example: string,
  extra?: Partial<VocabEntry>
): VocabEntry => ({ word, pos, meaningZh, example, ...extra });

/** 紧凑格式：[单词, 词性, 中文, 例句, 搭配?] */
export type CompactWord = [string, string, string, string, string?];

export function compactWords(items: CompactWord[]): VocabEntry[] {
  return items.map(([word, pos, meaningZh, example, collocations]) => ({
    word,
    pos,
    meaningZh,
    example,
    collocations,
  }));
}

export function lesson(title: string, items: CompactWord[]): VocabLessonGroup {
  return { title, words: compactWords(items) };
}

export function vocabStage(
  level: number,
  title: string,
  description: string,
  content: string,
  passScore: number,
  groups: VocabLessonGroup[]
): VocabStageData {
  return {
    level,
    title,
    description,
    content,
    passScore,
    lessonGroups: groups,
  };
}
