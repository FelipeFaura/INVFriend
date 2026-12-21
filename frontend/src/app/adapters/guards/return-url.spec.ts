import { Router } from "@angular/router";
import { TestBed } from "@angular/core/testing";
import { returnUrl } from "./return-url";

describe("Redirect after authentication", () => {
  for (const [destination, expected] of [
    ["/groups/g1?tab=members#list", "/groups/g1?tab=members#list"],
    ["/unirse/ABCD2345", "/unirse/ABCD2345"],
    ["//example.test", "/"],
    ["https://example.test", "/"],
    ["/login", "/"],
  ]) {
    it("validates " + destination, () => {
      const router = TestBed.inject(Router);
      spyOnProperty(router, "url").and.returnValue("/login?returnUrl=" + encodeURIComponent(destination));
      expect(returnUrl(router)).toBe(expected);
    });
  }
});
