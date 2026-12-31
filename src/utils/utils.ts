import type { User } from "@supabase/supabase-js";

export function getDday(expiry: string): number {
  // "YYYY-MM-DD"는 UTC 자정으로 파싱되므로 오늘(로컬 날짜)도 UTC 자정으로 맞춰 날짜끼리 비교
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(expiry).getTime() - today) / 86400000);
}

// 로컬 날짜 기준 "YYYY-MM-DD" (toISOString()은 UTC 기준이라 하루 전 날짜가 될 수 있음)
export function toDateString(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function cn(...classes: (string | undefined | false | null)[]): string {
  return classes.filter(Boolean).join(" ");
}
// import { clsx, type ClassValue } from "clsx"
// import { twMerge } from "tailwind-merge"

// export function cn(...inputs: ClassValue[]) {
//   return twMerge(clsx(inputs))
// }

export function ddayMeta(d: number) {
  if (d < 0)
    return {
      label: `만료`,
      color: "#ef4444",
      bg: "#fef2f2",
      border: "#fecaca",
    };
  if (d === 0)
    return {
      label: `D-Day`,
      color: "#ef4444",
      bg: "#fef2f2",
      border: "#fecaca",
    };
  if (d <= 2)
    return {
      label: `D-${d}`,
      color: "#ef4444",
      bg: "#fef2f2",
      border: "#fecaca",
    };
  if (d <= 7)
    return {
      label: `D-${d}`,
      color: "#d97706",
      bg: "#fffbeb",
      border: "#fde68a",
    };
  return {
    label: `D-${d}`,
    color: "#16a34a",
    bg: "#f0fdf4",
    border: "#bbf7d0",
  };
}

// 프로필 표시 이름: 선택한 항목(이름/닉네임) → 다른 항목 → 이메일 순
export function getDisplayName(user: User | null): string {
  const m = user?.user_metadata ?? {};
  const preferred = m.display_pref === "nickname" ? m.nickname : m.name;
  return preferred || m.nickname || m.name || user?.email || "";
}
