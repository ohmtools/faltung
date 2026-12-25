import { expect, it } from "vitest";

import { dragHandlers } from "./pointer";

const element = {
  getBoundingClientRect: () => ({ left: 100 }),
  setPointerCapture: () => {},
};

/** What is wished for while a pointer goes through `places`, from the first to the last */
function wishes(
  pointerType: string,
  letsFingersScroll: boolean,
  places: [x: number, y: number][],
) {
  const said: string[] = [];
  const on = dragHandlers({
    onPress: (x) => said.push(`press ${x}`),
    onDrag: (x) => said.push(`drag ${x}`),
    letsFingersScroll,
  });
  const pointer = {
    pointerType,
    isPrimary: true,
    button: 0,
    pointerId: 1,
    currentTarget: element,
  };
  const at = ([clientX, clientY]: [number, number]) =>
    ({ ...pointer, clientX, clientY }) as unknown as PointerEvent & {
      currentTarget: Element;
    };
  on.onPointerDown(at(places[0]));
  for (const place of places.slice(1)) on.onPointerMove(at(place));
  on.onPointerUp(at(places.at(-1)!));
  on.onPointerMove(at([900, 0]));
  return said;
}

it("a mouse on the plot is followed from its press on", () => {
  expect(
    wishes("mouse", true, [
      [150, 0],
      [151, 0],
      [90, 50],
    ]),
  ).toEqual(["press 50", "drag 51", "drag -10"]);
});

it("a finger on the plot is followed once it goes sideways", () => {
  expect(
    wishes("touch", true, [
      [150, 0],
      [155, 2],
      [160, 3],
      [158, 40],
    ]),
  ).toEqual(["drag 60", "drag 58"]);
});

it("a finger that goes up or down scrolls, whatever it does afterwards", () => {
  expect(
    wishes("touch", true, [
      [150, 0],
      [153, 10],
      [200, 12],
    ]),
  ).toEqual([]);
});

it("a finger lifted where it was put down is a tap", () => {
  expect(
    wishes("touch", true, [
      [150, 0],
      [153, 2],
    ]),
  ).toEqual(["press 53"]);
});

it("a press on the timeline is not taken for a drag because the hand shakes", () => {
  expect(
    wishes("mouse", false, [
      [150, 0],
      [153, 0],
    ]),
  ).toEqual(["press 50"]);
  expect(
    wishes("touch", false, [
      [150, 0],
      [158, 30],
    ]),
  ).toEqual(["press 50", "drag 58"]);
});
