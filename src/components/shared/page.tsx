import { Inbox } from "lucide-react";

export function PageHeader({ title, description, children }: {
  title: string; description?: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <div className="mt-1 text-[13px] text-muted-foreground">{description}</div>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ title, description, children }: {
  title: string; description: string; children?: React.ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface-2">
        <Inbox className="size-6 text-muted-foreground" aria-hidden />
      </span>
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {children}
    </div>
  );
}
