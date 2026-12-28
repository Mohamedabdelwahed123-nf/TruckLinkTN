import { Departures } from "@/components/home/departures";
import { Drivers } from "@/components/home/drivers";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Negotiation } from "@/components/home/negotiation";
import { searchTrips } from "@/server/queries/search";

export default async function HomePage() {
  const trips = await searchTrips({});
  return (
    <>
      <Hero />
      <Departures trips={trips} />
      <Negotiation />
      <Fleet />
      <Drivers />
    </>
  );
}
