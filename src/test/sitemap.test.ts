import { describe, expect, it } from "vitest";
import { getRouter } from "../router";
import { sitemapStaticPaths, sitemapXML } from "../lib/sitemap";

describe("public sitemap", () => {
  it("includes the six public pages and excludes private and noindex pages", async () => {
    const router = getRouter();
    await router.load();
    expect(sitemapStaticPaths(router)).toEqual(["/", "/about", "/contact", "/quote", "/services", "/track"]);
  });

  it("uses the public domain without invented modification dates", () => {
    const xml = sitemapXML("https://charteredplatinumcargo.click", [{ path: "/" }, { path: "/about" }]);
    expect(xml).toContain("<loc>https://charteredplatinumcargo.click/about</loc>");
    expect(xml).not.toContain("<lastmod>");
  });

  it("rejects paths that could expose query parameters or another origin", () => {
    for (const path of ["//other.example", "/track?n=PRIVATE", "/admin#secret"]) {
      expect(() => sitemapXML("https://charteredplatinumcargo.click", [{ path }])).toThrow("Invalid sitemap path");
    }
  });
});