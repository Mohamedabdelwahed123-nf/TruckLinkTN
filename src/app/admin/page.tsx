import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/page-header";
import { BarChart } from "@/components/ui/bar-chart";
import { ButtonLink } from "@/components/ui/button";
import { Stat, Stats } from "@/components/ui/stat";
import { countPerDay } from "@/core/domain/activity";
import { summarisePayments } from "@/core/domain/finance";
import { COMMISSION_RATE, formatTnd } from "@/core/domain/money";
import { ACTIVITY_DAYS, getAdminOverview } from "@/server/queries/admin";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  const overview = await getAdminOverview(await requireUser("ADMIN", "/admin"));
  const money = summarisePayments(overview.payments);
  const tasks = [
    { count: overview.pendingDrivers, text: "chauffeurs non vérifiés", href: "/admin/drivers", action: "Voir les dossiers" },
    { count: overview.unsettledPayments, text: "paiements à régler avec les chauffeurs", href: "/admin/payments", action: "Voir les paiements" },
  ];

  return (
    <>
      <PageHeader title="Aperçu" />
      <Stats>
        <Stat label="Commissions" value={formatTnd(money.commission)} note={`${COMMISSION_RATE * 100} % des paiements reçus`} />
        <Stat label="Volume payé" value={formatTnd(money.gross)} note={`${overview.bookings} réservations au total`} />
        <Stat label="Trajets ouverts" value={String(overview.openTrips)} note={`${overview.movingTrips} en route`} />
        <Stat label="Comptes" value={String(overview.clients + overview.drivers)} note={`${overview.clients} clients, ${overview.drivers} chauffeurs`} />
      </Stats>
      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="panel p-5 sm:p-7">
          <h2 className="mb-6 text-xl">Réservations créées, {ACTIVITY_DAYS} derniers jours</h2>
          <BarChart days={countPerDay(overview.bookingDates, ACTIVITY_DAYS)} unit="par jour" />
        </section>
        <section className="panel p-5 sm:p-7">
          <h2 className="text-xl">À traiter</h2>
          <ul>
            {tasks.map(({ count, text, href, action }) => (
              <li key={href} className="border-b py-5 last:border-b-0 last:pb-0">
                <p className="flex items-baseline gap-3">
                  <span className="figures text-4xl font-semibold">{count}</span>
                  <span className="text-soft">{text}</span>
                </p>
                <ButtonLink href={href} variant="outline" className="mt-3">
                  {action}
                </ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
