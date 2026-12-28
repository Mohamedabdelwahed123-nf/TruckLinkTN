import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/server/session";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser("ADMIN", "/admin");
  return <AppShell user={user}>{children}</AppShell>;
}
