import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-semibold tracking-[-0.05em]">
      <svg aria-hidden viewBox="0 0 32 32" className="size-7">
        <rect width="32" height="32" rx="9" fill="#e1e0cc" />
        <path d="M14 26 15.200 6h1.600L18 26z" fill="#000" />
        <path d="M5 26 11.500 6M27 26 20.500 6" stroke="#000" strokeWidth="2.400" strokeLinecap="round" />
      </svg>
      TruckGo
    </Link>
  );
}
