import { describe, expect, it } from "vitest";
import { homeFor, safeReturnPath } from "./routes";

describe("routes", () => {
  it("sends each role to its own area", () => {
    expect([homeFor("CLIENT"), homeFor("DRIVER"), homeFor("ADMIN")]).toEqual(["/client/dashboard", "/driver/dashboard", "/admin"]);
  });

  it("keeps internal return paths", () => {
    expect(safeReturnPath("/checkout/abc?x=1")).toBe("/checkout/abc?x=1");
  });

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", undefined, "/auth/login", "/\t/evil.com", "/\n/evil.com", "/x/..//evil.com"])(
    "refuses %s as a return path",
    (value) => expect(safeReturnPath(value)).toBeNull(),
  );
});
