import { Search } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Cell, Table } from "@/components/ui/table";
import { formatFullDay } from "@/lib/format";
import { getAdminUsers } from "@/server/queries/admin";
import { requireUser } from "@/server/session";
import { RoleSelect } from "./role-select";

export const metadata: Metadata = { title: "Comptes" };

const COLUMNS = [{ label: "Nom" }, { label: "Téléphone" }, { label: "Inscrit le" }, { label: "Réservations", numeric: true }, { label: "Rôle" }];

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requireUser("ADMIN", "/admin/users");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const users = await getAdminUsers(admin, query);

  return (
    <>
      <PageHeader title="Comptes" />
      <Form action="/admin/users" className="mb-6 flex gap-3" role="search">
        <input type="search" name="q" defaultValue={query} aria-label="Nom ou email" placeholder="Nom ou email" className="field max-w-sm" />
        <Button type="submit" variant="outline">
          <Search aria-hidden className="size-4" />
          Chercher
        </Button>
      </Form>
      {users.length === 0 ? (
        <Empty title="Aucun compte trouvé">Vérifiez l&apos;orthographe ou essayez avec l&apos;email.</Empty>
      ) : (
        <Table caption="Comptes" columns={COLUMNS}>
          {users.map((user) => (
            <tr key={user.id}>
              <Cell>
                {user.name}
                <span className="block text-soft">{user.email}</span>
              </Cell>
              <Cell className="whitespace-nowrap">{user.phoneNumber}</Cell>
              <Cell className="whitespace-nowrap">{formatFullDay(user.createdAt)}</Cell>
              <Cell numeric>{user._count.bookings}</Cell>
              <Cell>{user.id === admin.id ? "Administrateur (vous)" : <RoleSelect userId={user.id} name={user.name ?? "ce compte"} role={user.role} />}</Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
