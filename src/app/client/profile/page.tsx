import type { Metadata } from "next";
import { ProfileForms } from "@/components/account/profile-forms";
import { PageHeader } from "@/components/shell/page-header";
import { formatFullDay } from "@/lib/format";
import { getProfile } from "@/server/queries/client";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mon profil" };

export default async function ClientProfilePage() {
  const profile = await getProfile(await requireUser("CLIENT", "/client/profile"));
  return (
    <>
      <PageHeader title="Mon profil">Membre depuis le {formatFullDay(profile.createdAt)}.</PageHeader>
      <ProfileForms name={profile.name ?? ""} phoneNumber={profile.phoneNumber ?? ""} email={profile.email ?? ""} />
    </>
  );
}
