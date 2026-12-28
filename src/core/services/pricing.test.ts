import { describe, it, expect } from 'vitest';
import { PricingService, PricingParams } from './pricing.service';

describe('PricingService', () => {
  const service = new PricingService();

  it('should calculate price based on predefined route', () => {
    const params: PricingParams = {
      departureCity: 'Tunis',
      arrivalCity: 'Sfax',
      weight: 1000 // 1 ton
    };
    
    // Base route price is 180. 1 ton * 25 = 25. Total = 205
    const price = service.calculateRecommendedMaxPrice(params);
    expect(price).toBe(205);
  });

  it('should calculate price based on distance when no predefined route', () => {
    const params: PricingParams = {
      departureCity: 'Tataouine',
      arrivalCity: 'Bizerte',
      weight: 2000, // 2 tons
      distance: 600 // 600 km
    };
    
    // Base is 50 + (600 * 0.8) = 530
    // Weight is 2 * 25 = 50
    // Total = 580
    const price = service.calculateRecommendedMaxPrice(params);
    expect(price).toBe(580);
  });

  it('should apply urgency multiplier', () => {
    const params: PricingParams = {
      departureCity: 'Tunis',
      arrivalCity: 'Sfax',
      weight: 1000,
      isUrgent: true
    };
    
    // Predefined total was 205. With urgency (1.3) = 266.5, ceiling gets 267
    const price = service.calculateRecommendedMaxPrice(params);
    expect(price).toBe(267);
  });

  it('should detect invalid counter offers from the driver', () => {
    const recommended = 200;
    
    // Driver proposes higher than recommended -> INVALID
    const check1 = service.validateDriverPrice(250, recommended);
    expect(check1.valid).toBe(false);

    // Driver proposes way too low (<20%) -> INVALID
    const check2 = service.validateDriverPrice(10, recommended);
    expect(check2.valid).toBe(false);

    // Driver proposes acceptable -> VALID
    const check3 = service.validateDriverPrice(180, recommended);
    expect(check3.valid).toBe(true);
  });

  it('should give the same price in both directions', () => {
    const go = service.calculateRecommendedMaxPrice({ departureCity: 'Tunis', arrivalCity: 'Sfax', weight: 1000 });
    const back = service.calculateRecommendedMaxPrice({ departureCity: 'Sfax', arrivalCity: 'Tunis', weight: 1000 });
    expect(back).toBe(go);
  });

  it('should use the real distance when the route has no fixed price', () => {
    const near = service.calculateRecommendedMaxPrice({ departureCity: 'Tunis', arrivalCity: 'Bizerte', weight: 1000 });
    const far = service.calculateRecommendedMaxPrice({ departureCity: 'Tunis', arrivalCity: 'Tataouine', weight: 1000 });
    expect(far).toBeGreaterThan(near * 2);
  });
});
