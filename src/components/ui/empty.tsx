interface EmptyProps {
  readonly title: string;
  readonly children: React.ReactNode;
  readonly action?: React.ReactNode;
}

export function Empty({ title, children, action }: EmptyProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-panel border border-dashed border-line-strong p-6 sm:p-8">
      <h3 className="text-xl">{title}</h3>
      <p className="max-w-prose text-soft">{children}</p>
      {action}
    </div>
  );
}
