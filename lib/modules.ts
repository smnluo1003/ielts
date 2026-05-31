import { ModuleType } from "@prisma/client";

export const MODULE_META: Record<
  ModuleType,
  { label: string; labelZh: string; description: string; icon: string }
> = {
  VOCABULARY: {
    label: "Vocabulary",
    labelZh: "词汇",
    description: "1024 核心词 · 32 阶段 · 闪卡记忆",
    icon: "📚",
  },
  WRITING: {
    label: "Writing",
    labelZh: "写作",
    description: "Task 1/2 结构、衔接与范文要点",
    icon: "✍️",
  },
  LISTENING: {
    label: "Listening",
    labelZh: "听写",
    description: "与词汇 32 阶段对应 · 每阶段 32 句听写 · 播放后拼写整句",
    icon: "🎧",
  },
};

export const MODULES: ModuleType[] = [
  "VOCABULARY",
  "WRITING",
  "LISTENING",
];

export function modulePath(module: ModuleType) {
  return module.toLowerCase();
}

export function parseModule(value: string): ModuleType | null {
  const upper = value.toUpperCase();
  if (upper in MODULE_META) return upper as ModuleType;
  return null;
}
