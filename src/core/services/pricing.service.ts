import { estimateTrip } from '../domain/geo';

export interface PricingParams {
  departureCity: string;
  arrivalCity: string;
  weight: number; // en kg
  distance?: number; // en km (si disponible)
  isUrgent?: boolean;
}

/** Used only when a route cannot be placed on the map. */
const FALLBACK_BASE_PRICE = 150;

export class PricingService {
  private readonly BASE_PRICES = {
    cityPairs: {
      'Tunis-Sfax': 180,
      'Tunis-Sousse': 120,
      'Sfax-Sousse': 100,
    } as Record<string, number>,
    baseFee: 50,
    pricePerKm: 0.8,
    pricePerTon: 25,
    urgencyMultiplier: 1.3,
  };

  calculateRecommendedMaxPrice(params: PricingParams): number {
    const { departureCity, arrivalCity, weight, isUrgent = false } = params;
    const { cityPairs, baseFee, pricePerKm } = this.BASE_PRICES;

    const fixedPrice =
      cityPairs[`${departureCity}-${arrivalCity}`] ?? cityPairs[`${arrivalCity}-${departureCity}`];
    const distance = params.distance ?? estimateTrip(departureCity, arrivalCity)?.distanceKm;
    const distancePrice = distance === undefined ? FALLBACK_BASE_PRICE : baseFee + distance * pricePerKm;
    const basePrice = fixedPrice ?? distancePrice;

    const weightInTons = weight / 1000;
    const weightCost = weightInTons * this.BASE_PRICES.pricePerTon;

    let totalPrice = basePrice + weightCost;

    if (isUrgent) {
      totalPrice *= this.BASE_PRICES.urgencyMultiplier;
    }

    return Math.ceil(totalPrice);
  }

  validateDriverPrice(driverPrice: number, recommendedMaxPrice: number): { valid: boolean; reason?: string } {
    if (driverPrice > recommendedMaxPrice) {
      return { valid: false, reason: `Le prix proposé (${driverPrice} TND) dépasse le maximum recommandé (${recommendedMaxPrice} TND)` };
    }
    if (driverPrice < 0) {
      return { valid: false, reason: 'Le prix ne peut pas être négatif' };
    }

    const minimumAcceptable = recommendedMaxPrice * 0.2;
    if (driverPrice < minimumAcceptable) {
      return { valid: false, reason: `Le prix est trop bas. Minimum suggéré: ${minimumAcceptable} TND` };
    }

    return { valid: true };
  }

  suggestCounterOffer(currentOffer: number, recommendedMaxPrice: number, role: 'CLIENT' | 'DRIVER'): number {
    if (role === 'CLIENT') {
      const reduction = currentOffer * 0.12;
      return Math.max(Math.ceil(currentOffer - reduction), recommendedMaxPrice * 0.5);
    } else {
      const increase = currentOffer * 0.08;
      return Math.min(Math.ceil(currentOffer + increase), recommendedMaxPrice);
    }
  }
}
