import { gzipSync } from "node:zlib";

import { expect, test } from "./app";

/** What the first version took, compressed; a later one may only need less */
const MOST_KB = 353;

const isKatex = (code: string) => code.includes("KaTeX parse error");
const isItsStyle = (code: string) =>
  /font-family:\s*"?KaTeX/.test(code) && !/Geist/.test(code);

test("what the plot needs is small", async ({ app, page }) => {
  const sizes: Promise<[string, number]>[] = [];
  page.on("response", (response) => {
    if (!/\.(js|css)$/.test(new URL(response.url()).pathname)) return;
    sizes.push(
      response.body().then((body) => {
        const code = body.toString();
        return [
          response.url(),
          isKatex(code) || isItsStyle(code) ? 0 : gzipSync(body).length / 1000,
        ];
      }),
    );
  });
  await app.open();
  await page.waitForLoadState("networkidle");
  const loaded = await Promise.all(sizes);
  const sum = loaded.reduce((sum, [, size]) => sum + size, 0);
  expect(sum, JSON.stringify(loaded)).toBeLessThan(MOST_KB);
});
