import { describe, expect, it } from "vitest";
import { assertLocalDatabase, assertPreviewDatabase, isLocalDatabase } from "./database-url";

describe("local database guard", () => {
  it("recognises local addresses", () => {
    expect(isLocalDatabase("postgresql://postgres@127.0.0.1:5544/postgres")).toBe(true);
    expect(isLocalDatabase("postgresql://postgres@localhost/db")).toBe(true);
  });

  it("refuses remote hosts, even ones that mention localhost", () => {
    expect(isLocalDatabase("postgresql://u:p@ep-x.neon.tech/db")).toBe(false);
    expect(isLocalDatabase("postgresql://u:p@localhost.evil.com/db")).toBe(false);
    expect(isLocalDatabase("postgresql://localhost:p@ep-x.neon.tech/localhost")).toBe(false);
  });

  it("blocks seeding when the url is missing, remote or malformed", () => {
    expect(() => assertLocalDatabase(undefined)).toThrow("Refusé");
    expect(() => assertLocalDatabase("postgresql://u:p@ep-x.neon.tech/db")).toThrow("Refusé");
    expect(() => assertLocalDatabase("not a url")).toThrow("Refusé");
  });
});

describe("preview database guard", () => {
  const live = "postgresql://u:p@ep-live-1.eu.aws.neon.tech/db?sslmode=require";

  it("accepts a separate online database", () => {
    const preview = "postgresql://u:p@ep-preview-2.eu.aws.neon.tech/db";
    expect(assertPreviewDatabase(preview, [live, undefined])).toBe(preview);
  });

  it.each([undefined, "", "not a url", "postgresql://postgres@localhost/db", live, "postgresql://other:x@ep-live-1-pooler.eu.aws.neon.tech/other"])(
    "refuses %s",
    (url) => expect(() => assertPreviewDatabase(url, [live])).toThrow("Refusé"),
  );
});
