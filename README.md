# 雅思进阶学习 (IELTS Prep)

分模块（**词汇**、**写作**、**听写**）的雅思备考 Web 应用：注册登录、按阶段学习、自测批改，**达到及格线自动晋级**下一阶段。

## 功能

- 用户注册 / 登录（邮箱 + 密码，JWT Cookie 会话）
- **词汇模块**：32 个进阶阶段、**1024** 个核心词、每阶段 4 课 + 10 道自测题、**闪卡**与**完整词汇表**
- 写作 / 听写各 3 个阶段
- 学完本阶段全部课程后解锁自测
- 自测得分 ≥ 阶段及格线（默认 70%，部分阶段 75%）→ 自动进入下一阶段
- 学习中心展示各模块进度与最近自测记录

## 快速开始

```bash
cd /Users/xingzhiluo/TestA
npm install
npm run db:push
npm run db:seed
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)，先注册账号即可使用。

## 生产部署

域名：**https://ielts.workminty.com**

服务器路径：`/var/www/ielts-prep`，PM2 进程名 `ielts-prep`（端口 3002）。

更新部署（本地已配置 SSH 免密）：

```bash
./deploy/deploy.sh
```

首次部署还会自动创建 `/var/www/ielts-prep/.env`（含 JWT 密钥与 SQLite 数据库）。

## 技术栈

- Next.js 15 (App Router)
- Prisma + SQLite
- TypeScript

## 目录说明

- `prisma/schema.prisma` — 数据模型
- `data/ielts-vocabulary.ts` — 完整雅思词汇库（12 阶段 × 32 词）
- `prisma/seed-vocabulary.ts` — 词汇种子与闪卡数据
- `prisma/seed.ts` — 写作/听写种子
- `app/api/` — 认证、进度、自测 API
- `app/learn/` — 学习与自测页面

## 晋级规则

1. 只能学习/测试**当前已解锁**的最高阶段
2. 标记完成每课后累计进度
3. 全部课程完成后可进行自测
4. 自测达标后 `currentLevel + 1`，课程进度重置，进入新阶段
