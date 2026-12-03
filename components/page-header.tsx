interface PageHeaderProps {
  /** 위에 붙는 작은 라벨. 대문자 라벨은 자간을 벌린다 (DESIGN.md §5) */
  eyebrow?: string;
  title: string;
  description?: string;
}

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="pt-12 pb-9 sm:pt-20 sm:pb-12">
      {eyebrow ? <p className="text-ink-faint mb-4 text-[13px] font-medium">{eyebrow}</p> : null}
      <h1 className="display text-[clamp(1.875rem,5vw,2.75rem)] leading-[1.28] text-balance">
        {title}
      </h1>
      {description ? (
        <p className="text-ink-soft mt-5 max-w-[34rem] text-[1.0625rem] text-pretty">
          {description}
        </p>
      ) : null}
    </header>
  );
}
