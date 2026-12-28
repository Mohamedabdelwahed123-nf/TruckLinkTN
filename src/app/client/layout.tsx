import { AppShell } from "@/components/shell/app-shell";
import { requireUser } from "@/server/session";

export default async function ClientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser("CLIENT", "/client/dashboard");
  return <AppShell user={user}>{children}</AppShell>;
}
