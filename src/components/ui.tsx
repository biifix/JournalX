import Link from "next/link";

/** Shared page chrome for the redesigned screens. */

export function PageHeader({
  title,
  subtitle,
  crumbs,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  crumbs?: { href?: string; label: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-[12px] text-ink-3">
            {crumbs.map((c, i) => (
              <span key={c.label} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                {c.href ? (
                  <Link href={c.href} className="hover:text-ink">
                    {i === 0 && <span aria-hidden>← </span>}
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-[28px] font-semibold leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ink-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[9px] border border-line bg-surface p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[16px] font-semibold">{title}</h2>}
            {subtitle && <p className="mt-1 text-[12px] text-ink-3">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-[7px] bg-accent px-4 py-2.5 text-[13px] font-semibold text-accent-ink hover:opacity-90 disabled:opacity-50";
export const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-[7px] border border-line bg-surface px-4 py-2.5 text-[13px] font-medium text-ink hover:bg-surface-2 disabled:opacity-50";
export const fieldClass =
  "w-full rounded-[6px] border border-line bg-field px-3 py-2.5 text-[14px] text-ink placeholder:text-ink-3 [&[type=number]]:[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

export function SideBadge({ direction }: { direction: "long" | "short" }) {
  return (
    <span className="rounded-[4px] bg-surface-2 px-2.5 py-1 text-[11px] font-medium capitalize text-ink-2">
      {direction}
    </span>
  );
}
