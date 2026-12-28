import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { Empty } from "@/components/ui/empty";
import { Pill } from "@/components/ui/pill";
import { Cell, Table } from "@/components/ui/table";
import { formatTnd } from "@/core/domain/money";
import { formatDay, formatWeight } from "@/lib/format";
import { BOOKING_LABELS } from "@/lib/labels";
import { getAdminBookings } from "@/server/queries/admin";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Réservations" };

const COLUMNS = [{ label: "Départ" }, { label: "Trajet" }, { label: "Client" }, { label: "Chauffeur" }, { label: "Marchandise" }, { label: "Prix", numeric: true }, { label: "État" }];

export default async function AdminBookingsPage() {
  const bookings = await getAdminBookings(await requireUser("ADMIN", "/admin/bookings"));
  return (
    <>
      <PageHeader title="Réservations" />
      {bookings.length === 0 ? (
        <Empty title="Aucune réservation">Les réservations des clients s&apos;afficheront ici.</Empty>
      ) : (
        <Table caption="Réservations" columns={COLUMNS}>
          {bookings.map(({ id, trip, client, cargoType, weight, agreedPrice, requestedPrice, status }) => (
            <tr key={id}>
              <Cell className="whitespace-nowrap">{formatDay(trip.departureDate)}</Cell>
              <Cell className="whitespace-nowrap">
                {trip.departureCity} → {trip.arrivalCity}
              </Cell>
              <Cell>{client.name}</Cell>
              <Cell>{trip.driver.user.name}</Cell>
              <Cell>
                {cargoType}, {formatWeight(weight)}
              </Cell>
              <Cell numeric>{formatTnd(agreedPrice ?? requestedPrice ?? 0)}</Cell>
              <Cell>
                <Pill label={BOOKING_LABELS[status]} />
              </Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
