import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { PRIMARY_NAV } from "@/lib/site-links";

export function SiteHeader() {
  return (
    <header className="border-line/70 bg-canvas/85 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-6 sm:px-8 md:h-16">
        <Brand />
        <div className="flex items-center gap-4 md:gap-7">
          <nav aria-label="주요 메뉴" className="hidden items-center gap-7 md:flex">
            {PRIMARY_NAV.map((item) => (
              <Link key={item.href} href={item.href} className="text-ink-soft hover:text-ink text-[0.9375rem] font-medium transition-colors">{item.label}</Link>
            ))}
          </nav>
          {/* 맨 오른쪽은 테마 토글이다 (2026-12-03 에 화면 우측 아래에서 올라왔다).
              모바일에서는 메뉴가 하단 바에 있으므로 헤더에 이름과 이것 둘만 선다. */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
