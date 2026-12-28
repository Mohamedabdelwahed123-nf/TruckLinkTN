import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/server/session";

export default async function DriverLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser("DRIVER", "/driver/dashboard");
  return <AppShell user={user}>{children}</AppShell>;
}
