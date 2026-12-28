import Image from "next/image";
import { Logo } from "@/components/shell/logo";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col px-4 py-5 sm:px-10">
        <header>
          <Logo />
        </header>
        <main id="contenu" className="m-auto w-full max-w-md py-10">
          {children}
        </main>
      </div>
      <div aria-hidden className="relative overflow-hidden max-lg:hidden">
        <Image src="/images/camion-route.webp" alt="" fill loading="eager" sizes="(min-width: 1024px) 50vw, 1px" className="animate-kenburns object-cover object-[65%_center]" />
        <div className="grain absolute inset-0 opacity-50 mix-blend-overlay" />
        <div className="absolute inset-0 bg-linear-to-r from-black via-black/20 to-black/40" />
      </div>
    </div>
  );
}
