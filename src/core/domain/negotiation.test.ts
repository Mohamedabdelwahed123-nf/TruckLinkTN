import { describe, expect, it } from "vitest";
import { respondToOffer, type NegotiationState } from "./negotiation";

const clientOffer: NegotiationState = {
  askedPrice: 400,
  status: "PENDING",
  lastOffer: { amount: 350, proposedBy: "CLIENT", status: "PENDING" },
};

describe("respondToOffer", () => {
  it("accepting fixes the price of the offer on the table", () => {
    expect(respondToOffer(clientOffer, { by: "DRIVER", action: "ACCEPT" })).toEqual({
      negotiationStatus: "ACCEPTED",
      bookingStatus: "CONFIRMED",
      previousOfferStatus: "ACCEPTED",
      agreedPrice: 350,
      newOffer: null,
    });
  });

  it("rejecting ends the booking negotiation", () => {
    const result = respondToOffer(clientOffer, { by: "DRIVER", action: "REJECT" });
    expect(result.negotiationStatus).toBe("REJECTED");
    expect(result.bookingStatus).toBe("NEGOTIATION_FAILED");
    expect(result.agreedPrice).toBeNull();
  });

  it("countering replaces the offer and hands the turn to the other side", () => {
    const result = respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: 390 });
    expect(result.previousOfferStatus).toBe("COUNTERED");
    expect(result.bookingStatus).toBe("PENDING_NEGOTIATION");
    expect(result.newOffer).toEqual({ amount: 390, proposedBy: "DRIVER", status: "PENDING" });
  });

  it("nobody can accept their own offer", () => {
    expect(() => respondToOffer(clientOffer, { by: "CLIENT", action: "ACCEPT" })).toThrow(
      "C'est à l'autre partie de répondre",
    );
  });

  it("refuses a counter-offer without a valid amount", () => {
    expect(() => respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER" })).toThrow("Montant");
    expect(() => respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: -1 })).toThrow("Montant");
  });

  it("refuses a counter-offer equal to the current offer", () => {
    expect(() => respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: 350 })).toThrow(
      "identique",
    );
  });

  it("keeps counter-offers between a fifth of the asked price and the asked price", () => {
    expect(() => respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: 401 })).toThrow("400");
    expect(() => respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: 79 })).toThrow("80");
    expect(respondToOffer(clientOffer, { by: "DRIVER", action: "COUNTER", amount: 400 }).newOffer?.amount).toBe(400);
  });

  it("a finished negotiation cannot be reopened", () => {
    const done: NegotiationState = { ...clientOffer, status: "ACCEPTED" };
    expect(() => respondToOffer(done, { by: "DRIVER", action: "REJECT" })).toThrow("terminée");
  });
});
