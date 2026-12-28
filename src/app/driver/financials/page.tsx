import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { Empty } from "@/components/ui/empty";
import { Pill } from "@/components/ui/pill";
import { Stat, Stats } from "@/components/ui/stat";
import { Cell, Table } from "@/components/ui/table";
import { summarisePayments } from "@/core/domain/finance";
import { COMMISSION_RATE, formatTnd } from "@/core/domain/money";
import { formatFullDay } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, type Label } from "@/lib/labels";
import { getDriverPayments, type DriverPayment } from "@/server/queries/driver";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mes finances" };

const COLUMNS = [
  { label: "Date" },
  { label: "Trajet" },
  { label: "Paiement" },
  { label: "Prix", numeric: true },
  { label: "Commission", numeric: true },
  { label: "Pour vous", numeric: true },
  { label: "État" },
];

function stateOf({ status, settlementStatus, paymentMethod, booking }: DriverPayment): Label {
  if (status === "PENDING") return { text: "À la livraison", tone: "info" };
  if (status === "REFUNDED") return { text: "Remboursé au client", tone: "neutral" };
  if (status !== "SUCCESS") return { text: "Annulé", tone: "neutral" };
  if (settlementStatus === "SETTLED") return { text: "Réglé", tone: "good" };
  if (booking.status !== "DELIVERED") return { text: "Versé après livraison", tone: "info" };
  return { text: paymentMethod === "CASH" ? "Commission à verser" : "Versement à venir", tone: "amber" };
}

export default async function FinancialsPage() {
  const payments = await getDriverPayments(await requireUser("DRIVER", "/driver/financials"));
  const money = summarisePayments(payments);
  return (
    <>
      <PageHeader title="Mes finances">TruckGo garde {COMMISSION_RATE * 100} % de chaque prix convenu.</PageHeader>
      <Stats>
        <Stat label="Gagné, commission déduite" value={formatTnd(money.driverNet)} />
        <Stat label="TruckGo vous doit" value={formatTnd(money.payoutDue)} note="Paiements en ligne à vous verser" />
        <Stat label="Vous devez à TruckGo" value={formatTnd(money.commissionDue)} note="Commissions sur les espèces reçues" />
        <Stat label="À recevoir à la livraison" value={formatTnd(money.awaitingDelivery)} />
      </Stats>
      <h2 className="mb-4 mt-12 text-xl">Paiements</h2>
      {payments.length === 0 ? (
        <Empty title="Aucun paiement">Les paiements de vos clients s&apos;afficheront ici.</Empty>
      ) : (
        <Table caption="Paiements" columns={COLUMNS}>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <Cell className="whitespace-nowrap">{formatFullDay(payment.createdAt)}</Cell>
              <Cell>
                {payment.booking.trip.departureCity} → {payment.booking.trip.arrivalCity}
                <span className="block text-soft">{payment.booking.client.name}</span>
              </Cell>
              <Cell>{PAYMENT_METHOD_LABELS[payment.paymentMethod]}</Cell>
              <Cell numeric>{formatTnd(payment.amount)}</Cell>
              <Cell numeric>−{formatTnd(payment.adminCommission)}</Cell>
              <Cell numeric>{formatTnd(payment.net)}</Cell>
              <Cell>
                <Pill label={stateOf(payment)} />
              </Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
