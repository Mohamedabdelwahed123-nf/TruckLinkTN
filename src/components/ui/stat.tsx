interface StatProps {
  readonly label: string;
  readonly value: string;
  readonly note?: string;
}

export function Stats({ children }: Readonly<{ children: React.ReactNode }>) {
  return <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border bg-line lg:grid-cols-4">{children}</dl>;
}

export function Stat({ label, value, note }: StatProps) {
  return (
    <div className="flex flex-col bg-asphalt p-4 sm:p-5">
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="figures mt-auto pt-3 text-3xl font-semibold sm:text-4xl">{value}</dd>
      {note && <dd className="mt-1 text-xs text-soft">{note}</dd>}
    </div>
  );
}
