import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "雅思进阶 · IELTS Prep",
  description: "词汇、写作、听写分模块进阶学习与自测",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
