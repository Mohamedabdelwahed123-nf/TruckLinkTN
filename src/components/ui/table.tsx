import { cn } from "@/lib/utils";

interface TableProps {
  readonly caption: string;
  readonly columns: readonly { readonly label: string; readonly numeric?: boolean }[];
  readonly children: React.ReactNode;
}

/** Scrolls inside its own frame on small screens. */
export function Table({ caption, columns, children }: TableProps) {
  return (
    <div className="panel overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map(({ label, numeric }) => (
              <th key={label} scope="col" className={cn("whitespace-nowrap px-4 py-3 font-normal text-soft", numeric && "text-right")}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr]:border-t">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ numeric, className, children }: Readonly<{ numeric?: boolean; className?: string; children: React.ReactNode }>) {
  return <td className={cn("px-4 py-3.5 align-middle", numeric && "figures whitespace-nowrap text-right text-lg font-semibold", className)}>{children}</td>;
}
