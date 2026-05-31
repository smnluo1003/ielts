import { ModuleType, PrismaClient } from "@prisma/client";
import { seedVocabularyModule } from "./seed-vocabulary";
import { seedListeningModule } from "./seed-listening";
import { TOTAL_VOCAB_COUNT } from "../data/ielts-vocabulary";

const prisma = new PrismaClient();

type StageSeed = {
  level: number;
  title: string;
  description: string;
  content: string;
  passScore: number;
  lessons: { title: string; body: string; example?: string }[];
  questions: {
    prompt: string;
    options?: string[];
    correctAnswer: string;
    explanation?: string;
  }[];
};

const WRITING_STAGES: StageSeed[] = [
  {
    level: 1,
    title: "Task 1 概述",
    description: "图表作文结构与概述段",
    content: "学习如何写 overview 与准确描述主要趋势。",
    passScore: 70,
    lessons: [
      {
        title: "四段结构",
        body: "Introduction（改写题目）→ Overview（整体趋势）→ Body 1 → Body 2。Overview 不可缺。",
      },
      {
        title: "时态选择",
        body: "过去时间图表用一般过去时；无时间轴的流程图可用现在时。",
        example: "The proportion rose from 10% to 30% between 2000 and 2010.",
      },
      {
        title: "数据表达",
        body: "account for, represent, constitute；double, halve, peak at, level off",
      },
    ],
    questions: [
      {
        prompt: "Task 1 必须包含:",
        options: ["Overview", "Personal opinion", "Story ending", "Greeting"],
        correctAnswer: "Overview",
      },
      {
        prompt: "'Level off' means:",
        options: ["become stable", "fall sharply", "start", "disappear"],
        correctAnswer: "become stable",
      },
      {
        prompt: "Introduction 主要做什么?",
        options: ["改写题目", "提出解决方案", "引用名言", "写传记"],
        correctAnswer: "改写题目",
      },
      {
        prompt: "描述过去数据常用时态:",
        options: ["past simple", "future perfect", "imperative", "subjunctive only"],
        correctAnswer: "past simple",
      },
      {
        prompt: "'Account for' 常用于:",
        options: ["说明比例", "道歉", "问路", "点餐"],
        correctAnswer: "说明比例",
      },
    ],
  },
  {
    level: 2,
    title: "Task 2 议论文",
    description: "观点类与讨论类题型",
    content: "掌握 position、主体段论证与结论。",
    passScore: 70,
    lessons: [
      {
        title: "题型识别",
        body: "Agree/Disagree; Discuss both views; Advantages & disadvantages; Problem/Solution",
      },
      {
        title: "主体段 PEEL",
        body: "Point → Explanation → Example → Link back to question",
        example: "One reason is that... For instance... Therefore, this supports the view that...",
      },
      {
        title: "衔接手段",
        body: "However, Nevertheless, On the other hand, As a result, In conclusion",
      },
    ],
    questions: [
      {
        prompt: "Discuss both views 需要:",
        options: ["两方都讨论并表明立场", "只写一方", "不写结论", "只列单词"],
        correctAnswer: "两方都讨论并表明立场",
      },
      {
        prompt: "PEEL 中 E 代表:",
        options: ["Explanation", "Email", "Exit", "Exam"],
        correctAnswer: "Explanation",
      },
      {
        prompt: "'Nevertheless' 表示:",
        options: ["转折", "因果", "举例", "顺序"],
        correctAnswer: "转折",
      },
      {
        prompt: "结论段应:",
        options: ["重申立场并总结", "引入新论点", "抄题目", "留空"],
        correctAnswer: "重申立场并总结",
      },
      {
        prompt: "Agree/Disagree 题必须:",
        options: ["明确同意或不同意", "避免立场", "只描述图表", "用 bullet only"],
        correctAnswer: "明确同意或不同意",
      },
    ],
  },
  {
    level: 3,
    title: "高分衔接与句式",
    description: "复杂句与学术语气",
    content: "适度使用从句、分词结构，避免口语化。",
    passScore: 75,
    lessons: [
      {
        title: "名词化",
        body: "develop → development; aware → awareness; 使表达更正式。",
        example: "There has been a significant development in technology.",
      },
      {
        title: "让步从句",
        body: "Although / While / Even though + 从句, 主句",
        example: "Although online learning is convenient, face-to-face interaction remains valuable.",
      },
      {
        title: "避免口语",
        body: "少用 lots of, kids, stuff；改用 a large number of, children, factors",
      },
    ],
    questions: [
      {
        prompt: "'Awareness' 来自:",
        options: ["aware", "awake", "award", "away"],
        correctAnswer: "aware",
      },
      {
        prompt: "正式表达“许多因素”:",
        options: ["numerous factors", "lots of stuff", "tons of things", "kids"],
        correctAnswer: "numerous factors",
      },
      {
        prompt: "Although 引导:",
        options: ["让步从句", "时间从句", "定语从句", "表语从句"],
        correctAnswer: "让步从句",
      },
      {
        prompt: "名词化可使文风:",
        options: ["更学术", "更口语", "更随意", "更短"],
        correctAnswer: "更学术",
      },
      {
        prompt: "高分作文应避免:",
        options: ["过度堆砌难词", "段落清晰", "回应题目", "逻辑连贯"],
        correctAnswer: "过度堆砌难词",
      },
    ],
  },
];

async function seedModule(module: ModuleType, stages: StageSeed[]) {
  await prisma.stage.deleteMany({ where: { module } });

  for (const stage of stages) {
    await prisma.stage.create({
      data: {
        module,
        level: stage.level,
        title: stage.title,
        description: stage.description,
        content: stage.content,
        passScore: stage.passScore,
        lessons: {
          create: stage.lessons.map((l, i) => ({
            order: i + 1,
            title: l.title,
            body: l.body,
            example: l.example ?? null,
          })),
        },
        questions: {
          create: stage.questions.map((q, i) => ({
            order: i + 1,
            prompt: q.prompt,
            options: q.options ? JSON.stringify(q.options) : null,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation ?? null,
          })),
        },
      },
    });
  }
}

async function main() {
  const vocab = await seedVocabularyModule(prisma);
  const listening = await seedListeningModule(prisma);
  await seedModule("WRITING", WRITING_STAGES);
  console.log(
    `Seed completed: vocabulary ${vocab.stages} stages / ${TOTAL_VOCAB_COUNT} words; listening ${listening.stages} stages / ${listening.totalSentences} sentences; writing 3 stages`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
