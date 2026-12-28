import { COMMISSION_RATE, formatTnd, splitPayment } from "@/core/domain/money";
import { FloatingShapes } from "../motion/floating-shapes";
import { ButtonLink } from "../ui/button";

const EXAMPLE_PRICE = 600;

export function Drivers() {
  const { amount, commission, driverNet } = splitPayment(EXAMPLE_PRICE);
  return (
    <section id="chauffeurs" className="relative isolate overflow-hidden border-t">
      <FloatingShapes className="-z-10" />
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-8 lg:grid-cols-[7fr_5fr] lg:items-center lg:py-36">
        <div>
          <h2 className="text-5xl sm:text-6xl lg:text-7xl">Vous roulez déjà. Ne roulez plus à vide.</h2>
          <p className="mt-6 max-w-prose text-lg text-soft">
            Publiez votre trajet, fixez votre prix et choisissez vos clients. L&apos;inscription est gratuite : vos documents sont vérifiés par
            notre équipe, puis vous publiez autant de trajets que vous voulez.
          </p>
          <ButtonLink href="/auth/register?role=DRIVER" arrow className="mt-8">
            Devenir chauffeur
          </ButtonLink>
        </div>
        <dl className="panel bg-asphalt/85 p-6 backdrop-blur-sm sm:p-8">
          <div className="flex items-baseline justify-between gap-4 pb-4">
            <dt>Prix convenu</dt>
            <dd className="figures text-2xl font-semibold">{formatTnd(amount)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b pb-4 text-soft">
            <dt>Commission TruckGo ({COMMISSION_RATE * 100} %)</dt>
            <dd className="figures text-2xl font-semibold">−{formatTnd(commission)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-5">
            <dt className="font-medium">Pour vous</dt>
            <dd className="figures text-5xl font-semibold text-amber">{formatTnd(driverNet)}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
