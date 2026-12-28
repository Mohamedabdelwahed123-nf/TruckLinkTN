export const TRUCK_TYPES = ["Frigorifique", "Bâché", "Plateau", "Citerne"] as const;
export type TruckType = (typeof TRUCK_TYPES)[number];
