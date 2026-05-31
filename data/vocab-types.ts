export type VocabEntry = {
  word: string;
  pos: string;
  phonetic?: string;
  meaningZh: string;
  meaningEn?: string;
  example: string;
  exampleZh?: string;
  collocations?: string;
};

export type VocabLessonGroup = {
  title: string;
  words: VocabEntry[];
};

export type VocabStageData = {
  level: number;
  title: string;
  description: string;
  content: string;
  passScore: number;
  lessonGroups: VocabLessonGroup[];
};
