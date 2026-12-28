import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Empty } from "@/components/ui/empty";
import { Pill } from "@/components/ui/pill";
import { Stat, Stats } from "@/components/ui/stat";
import { Cell, Table } from "@/components/ui/table";
import { summarisePayments } from "@/core/domain/finance";
import { formatTnd } from "@/core/domain/money";
import { formatDay } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { settlePaymentAction } from "@/server/actions";
import { getAdminPayments, getPaymentLines, type AdminPayment } from "@/server/queries/admin";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Paiements" };

const COLUMNS = [{ label: "Date" }, { label: "Trajet" }, { label: "Paiement" }, { label: "Prix", numeric: true }, { label: "Commission", numeric: true }, { label: "Règlement" }];

function Settlement({ payment }: Readonly<{ payment: AdminPayment }>) {
  const driver = payment.booking.trip.driver.user.name ?? "le chauffeur";
  if (payment.status === "REFUNDED") return <Pill label={{ text: "Remboursé", tone: "neutral" }} />;
  if (payment.status === "FAILED") return <Pill label={{ text: "Annulé", tone: "neutral" }} />;
  if (payment.status !== "SUCCESS") return <Pill label={{ text: "Pas encore encaissé", tone: "neutral" }} />;
  if (payment.settlementStatus === "SETTLED") return <Pill label={{ text: "Réglé", tone: "good" }} />;
  if (payment.booking.status !== "DELIVERED") return <Pill label={{ text: "Après la livraison", tone: "info" }} />;

  const cash = payment.paymentMethod === "CASH";
  const amount = formatTnd(cash ? payment.adminCommission : payment.amount - payment.adminCommission);
  return (
    <ActionButton
      action={settlePaymentAction}
      values={{ paymentId: payment.id }}
      success="Règlement enregistré."
      confirm={{
        title: "Enregistrer ce règlement ?",
        text: cash ? `${driver} vous a versé ${amount} de commission.` : `Vous avez versé ${amount} à ${driver}.`,
        yes: "Marquer comme réglé",
      }}
    >
      {cash ? `Recevoir ${amount}` : `Verser ${amount}`}
    </ActionButton>
  );
}

export default async function AdminPaymentsPage() {
  const admin = await requireUser("ADMIN", "/admin/payments");
  const [payments, lines] = await Promise.all([getAdminPayments(admin), getPaymentLines(admin)]);
  const money = summarisePayments(lines);
  return (
    <>
      <PageHeader title="Paiements" />
      <Stats>
        <Stat label="Volume payé" value={formatTnd(money.gross)} />
        <Stat label="Commissions" value={formatTnd(money.commission)} />
        <Stat label="À verser aux chauffeurs" value={formatTnd(money.payoutDue)} />
        <Stat label="À recevoir des chauffeurs" value={formatTnd(money.commissionDue)} />
      </Stats>
      <div className="mt-8">
        {payments.length === 0 ? (
          <Empty title="Aucun paiement">Les paiements des clients s&apos;afficheront ici.</Empty>
        ) : (
          <Table caption="Paiements" columns={COLUMNS}>
            {payments.map((payment) => (
              <tr key={payment.id}>
                <Cell className="whitespace-nowrap">{formatDay(payment.createdAt)}</Cell>
                <Cell>
                  <span className="whitespace-nowrap">
                    {payment.booking.trip.departureCity} → {payment.booking.trip.arrivalCity}
                  </span>
                  <span className="block text-soft">
                    {payment.booking.client.name}, avec {payment.booking.trip.driver.user.name}
                  </span>
                </Cell>
                <Cell>{PAYMENT_METHOD_LABELS[payment.paymentMethod]}</Cell>
                <Cell numeric>{formatTnd(payment.amount)}</Cell>
                <Cell numeric>{formatTnd(payment.adminCommission)}</Cell>
                <Cell>
                  <Settlement payment={payment} />
                </Cell>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </>
  );
}
