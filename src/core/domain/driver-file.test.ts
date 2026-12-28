import { describe, expect, it } from "vitest";
import { driverSteps } from "./driver-file";

const docs = (status: "PENDING" | "VALID" | "INVALID", count = 5) => Array.from({ length: count }, () => ({ status }));

describe("driverSteps", () => {
  it("starts with documents to send", () => {
    expect(driverSteps({ isVerified: false, documents: [], trucks: 0, documentsNeeded: 5 })).toEqual({ documents: "todo", truck: "todo", review: "todo" });
  });
  it("waits for the team once everything is sent", () => {
    expect(driverSteps({ isVerified: false, documents: docs("PENDING"), trucks: 1, documentsNeeded: 5 })).toEqual({ documents: "done", truck: "done", review: "waiting" });
  });
  it("reopens documents when one is refused", () => {
    const documents = [...docs("VALID", 4), ...docs("INVALID", 1)];
    expect(driverSteps({ isVerified: false, documents, trucks: 1, documentsNeeded: 5 })).toMatchObject({ documents: "todo", review: "todo" });
  });
  it("is complete for a verified driver", () => {
    expect(driverSteps({ isVerified: true, documents: docs("VALID"), trucks: 1, documentsNeeded: 5 })).toEqual({ documents: "done", truck: "done", review: "done" });
  });
});
