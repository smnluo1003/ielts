"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

type HeaderProps = {
  userName?: string;
};

export function Header({ userName }: HeaderProps) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="header container">
      <Link href="/dashboard" className="logo">
        雅思<span>进阶</span>
      </Link>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {userName && (
          <span style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            {userName}
          </span>
        )}
        <button type="button" className="btn btn-ghost" onClick={logout}>
          退出
        </button>
      </div>
    </header>
  );
}
