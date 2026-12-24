// ohmtools/design: solid/src/lib/ohmtools/level.ts (copied by `ohmtools-design add`, do not edit)
import { type Accessor, createEffect, createMemo } from "solid-js";
import type { Opening } from "./opening";
import { type Level as HistoryLevel, openLevel } from "./page-history";

export type Level = Omit<HistoryLevel, "order"> & { opening: Opening };

export function createLevel(level: Accessor<Level | undefined>): void {
  const layer = createMemo(() => level()?.layer);
  const order = createMemo(() => level()?.opening.order);
  createEffect(
    () => ({ layer: layer(), order: order() }),
    ({ layer, order }) => {
      if (!layer || !order) return undefined;
      const back = (shownByBrowser: boolean) => level()?.back(shownByBrowser) ?? false;
      return openLevel({ layer, order, back });
    },
  );
}
