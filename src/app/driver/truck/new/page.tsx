import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { getDriverFile } from "@/server/queries/driver";
import { requireUser } from "@/server/session";
import { TruckForm } from "./truck-form";

export const metadata: Metadata = { title: "Camion" };

export default async function TruckFormPage({ searchParams }: PageProps<"/driver/truck/new">) {
  const { id } = await searchParams;
  const { trucks } = await getDriverFile(await requireUser("DRIVER", "/driver/truck/new"));
  const truck = trucks.find((item) => item.id === id);
  if (id && !truck) notFound();
  return (
    <>
      <PageHeader title={truck ? `Modifier ${truck.brand} ${truck.model}` : "Ajouter un camion"} />
      <TruckForm truck={truck} />
    </>
  );
}
