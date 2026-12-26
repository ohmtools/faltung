import type { App } from "./app";

export const DEFAULT = {
  f: "rect(t/T)",
  g: "rect(t/T)",
  T: "1",
  a: "-2",
  b: "2",
};
export const OTHER = {
  f: "tri(t/T)",
  g: "2*rect(t/T) + 1",
  T: "2",
  a: "-3",
  b: "3",
};

export const inAddress = (app: App) =>
  Object.fromEntries(
    new URLSearchParams(new URL(app.page.url()).hash.slice(1)),
  );
