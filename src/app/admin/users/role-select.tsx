"use client";

import type { Role } from "@prisma/client";
import { useState } from "react";
import { ActionButton } from "@/components/ui/action-button";
import { changeUserRoleAction } from "@/server/actions";

const ROLES: Readonly<Record<Role, string>> = { CLIENT: "Client", DRIVER: "Chauffeur", ADMIN: "Administrateur" };

export function RoleSelect({ userId, name, role }: Readonly<{ userId: string; name: string; role: Role }>) {
  const [chosen, setChosen] = useState<Role>(role);
  return (
    <div className="flex items-center gap-2">
      <select aria-label={`Rôle de ${name}`} value={chosen} onChange={(event) => setChosen(event.target.value as Role)} className="field min-h-11 w-40 py-1 text-sm">
        {Object.entries(ROLES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {chosen !== role && (
        <ActionButton
          action={changeUserRoleAction}
          values={{ userId, role: chosen }}
          success="Rôle modifié."
          confirm={{ title: "Changer ce rôle ?", text: `${name} aura désormais les droits « ${ROLES[chosen]} ».`, yes: "Changer le rôle" }}
        >
          Appliquer
        </ActionButton>
      )}
    </div>
  );
}
