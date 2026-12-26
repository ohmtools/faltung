import { expect, xOfT, type App, type Functions } from "./app";
import { stillPictureOf, type Ink, type Picture, type Spot } from "./pictures";

const RANGE = { a: "-2.5", b: "2.5" };
export const LINE = 4;

/**
 * The plot at each of the times, and where a time and a value are in it.
 * The scale comes from what `ruler` draws: something that goes from 0 to 1.
 */
export async function drawn(
  app: App,
  functions: Functions,
  times: number[],
  ruler: Ink,
) {
  await app.openAt(0, { ...functions, ...RANGE });
  const left = await xOfT(app);
  await app.page.keyboard.press("End");
  const right = await xOfT(app);
  const pictures: Picture[] = [];
  for (const t of times) {
    await app.goToShare((t + 2.5) / 5);
    pictures.push(await stillPictureOf(app.plot));
  }
  const rows = pictures[0].spots(ruler).map(({ y }) => y);
  const [one, zero] = [Math.min(...rows), Math.max(...rows)];
  return {
    pictures,
    x: (time: number) => left + ((time + 2.5) / 5) * (right - left),
    y: (value: number) => zero + value * (one - zero),
  };
}

export const expectNear = (value: number, expected: number) =>
  expect(
    Math.abs(value - expected),
    `${value} instead of ${expected}`,
  ).toBeLessThanOrEqual(LINE);

export const span = (spots: Spot[], axis: "x" | "y") => {
  const values = spots.map((spot) => spot[axis]);
  return [Math.min(...values), Math.max(...values)];
};
