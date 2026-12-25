import {
  type Accessor,
  createContext,
  createMemo,
  createSignal,
  onCleanup,
  type ParentProps,
  useContext,
} from "solid-js";

/** The room beside a plot, for the numbers at its axes */
export type Sides = { left: number; right: number };

export const NO_SIDES: Sides = { left: 0, right: 0 };

export const isSame = (a: Sides, b: Sides) =>
  a.left === b.left && a.right === b.right;

const widestOf = (all: Sides[]): Sides => ({
  left: Math.max(0, ...all.map(({ left }) => left)),
  right: Math.max(0, ...all.map(({ right }) => right)),
});

const SidesContext = createContext<(own: Accessor<Sides>) => Accessor<Sides>>(
  (own) => own,
);

/** The room beside a plot that needs `own`, more if another one next to it does */
export const useSides = (own: Accessor<Sides>) => useContext(SidesContext)(own);

/** Plots within it keep the same room at their sides, so that t is at the same place in all */
export function SameSides(props: ParentProps) {
  const [all, setAll] = createSignal<Accessor<Sides>[]>([], {
    ownedWrite: true,
  });
  const widest = createMemo(() => widestOf(all().map((sides) => sides())), {
    equals: isSame,
  });
  const join = (own: Accessor<Sides>) => {
    setAll((others) => [...others, own]);
    onCleanup(() =>
      setAll((others) => others.filter((other) => other !== own)),
    );
    return widest;
  };
  return <SidesContext value={join}>{props.children}</SidesContext>;
}
