import { readFileSync } from "node:fs";
import path from "node:path";

import type { Page } from "@playwright/test";

import { expect, m, test, WITHOUT_MOTION } from "./app";
import { serve } from "./server";

const ready = (page: Page) =>
  page.evaluate(async () => void (await navigator.serviceWorker.ready));

test.describe("with a service worker", () => {
  test.use({
    ...WITHOUT_MOTION,
    serviceWorkers: "allow",
    expectedErrors: /interactive-widget|KaTeX_|ERR_FAILED/,
  });

  test("works offline after the first visit", async ({
    app,
    page,
    context,
  }) => {
    await app.open();
    await ready(page);
    await context.setOffline(true);
    await page.reload();
    await app.field("f").fill("tri(t/T)");
    await app.goToShare(0.5);
    await expect(app.result).toHaveText("(f∗g)(t) = 0,750 T");
    await app.goTo(m.properties);
    await expect(page.getByRole("math").first()).toBeVisible();
  });

  test("formulas look as they should offline, too", async ({
    app,
    page,
    context,
  }) => {
    await app.open();
    await ready(page);
    await context.setOffline(true);
    await page.reload();
    await app.goTo(m.guide);
    await app.goTo(m.properties);
    await expect(page.getByRole("math").first()).toBeVisible();
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts]
        .filter(({ status }) => status !== "unloaded")
        .map(({ status }) => status);
    });
    expect(new Set(fonts)).toEqual(new Set(["loaded"]));
  });

  test("a new version waits until the person wants it", async ({
    app,
    page,
    baseURL,
  }) => {
    let isUpdated = false;
    await using server = await serve(baseURL!, {
      added: (path) => (path === "/sw.js" && isUpdated ? "\n// new" : ""),
    });
    await page.goto(server.url);
    await ready(page);
    await page.reload();
    await expect(app.plot).toBeVisible();
    // Firefox calls what a reload breaks off an error of the service worker.
    await page.waitForLoadState("networkidle");
    isUpdated = true;
    await page.reload();
    await expect(app.toast(m.updateReady)).toBeVisible();
    await app.field("f").fill("tri(t/T)");
    await expect.poll(() => page.url()).toContain("f=tri");
    await expect(app.toast(m.updateReady)).toBeVisible();

    await Promise.all([
      page.waitForEvent("load"),
      page.getByRole("button", { name: m.reload }).click(),
    ]);
    await expect(app.field("f")).toHaveValue("tri(t/T)");
    await expect(app.t).toHaveText(/^t = \S+ T$/);
    await expect(app.toast(m.updateReady)).toHaveCount(0);
    expect(
      await page.evaluate(
        async () => !(await navigator.serviceWorker.ready).waiting,
      ),
    ).toBe(true);
  });

  test("another tab stays as it is and offers it, too, in the language shown", async ({
    context,
    page,
    baseURL,
  }) => {
    let isUpdated = false;
    await using server = await serve(baseURL!, {
      added: (path) => (path === "/sw.js" && isUpdated ? "\n// new" : ""),
    });
    await page.goto(server.url);
    await ready(page);
    await page.reload();
    const other = await context.newPage();
    await other.goto(server.url);
    await other.evaluate(() => (document.body.dataset.old = ""));
    isUpdated = true;
    await page.reload();
    const offer = (page: Page, text: string) =>
      page.getByText(text, { exact: true });
    await expect(offer(other, m.updateReady)).toBeVisible();
    await Promise.all([
      page.waitForEvent("load"),
      page.getByRole("button", { name: m.reload }).click(),
    ]);
    await page.evaluate(() => localStorage.setItem("faltung-locale", "en"));
    await expect(offer(other, "A new version is available.")).toBeVisible();
    await expect(other.locator("body")).toHaveAttribute("data-old");
    await Promise.all([
      other.waitForEvent("load"),
      other.getByRole("button", { name: "Reload" }).click(),
    ]);
    await expect(other.locator("body")).not.toHaveAttribute("data-old");
  });

  test("a page of an older version can call up the new one", async ({
    page,
    baseURL,
  }) => {
    let isUpdated = false;
    await using server = await serve(baseURL!, {
      added: (path) => (path === "/sw.js" && isUpdated ? "\n// new" : ""),
    });
    await page.goto(server.url);
    await ready(page);
    await page.reload();
    isUpdated = true;
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
      while (!registration.waiting)
        await new Promise((resolve) => setTimeout(resolve, 20));
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    });
    // The page loads itself anew meanwhile.
    const isDone = () =>
      page
        .evaluate(async () => {
          const { active, waiting } = await navigator.serviceWorker.ready;
          return !waiting && active?.state === "activated";
        })
        .catch(() => false);
    await expect.poll(isDone).toBe(true);
  });
});

test("works under the rules its server sends along", async ({
  app,
  page,
  baseURL,
}) => {
  const configuration = readFileSync(
    path.resolve(import.meta.dirname, "../static-web-server.toml"),
    "utf8",
  );
  const everywhere = configuration.split("[[advanced.headers]]")[1];
  const headers = Object.fromEntries(
    [...everywhere.matchAll(/^([\w-]+) = "(.*)"$/gm)]
      .filter(([, name]) => name !== "source")
      // There is no certificate here
      .map(([, name, value]) => [
        name,
        value.replace("; upgrade-insecure-requests", ""),
      ]),
  );
  expect(headers["Content-Security-Policy"]).toContain("default-src 'self'");
  await using server = await serve(baseURL!, { headers });
  await page.addInitScript(() => {
    addEventListener(
      "securitypolicyviolation",
      ({ violatedDirective, blockedURI }) =>
        console.error("forbidden", violatedDirective, blockedURI),
    );
  });
  await page.goto(server.url);
  await app.field("f").fill("tri(t/T)");
  await expect(app.t).toBeVisible();
  for (const name of [m.guide, m.properties]) await app.goTo(name);
  await expect(page.getByRole("math").first()).toBeVisible();
});
