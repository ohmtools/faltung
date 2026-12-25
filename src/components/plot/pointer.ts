const SLOP = 6;

type Wishes = {
  /** Pressed or tapped at x, in pixels from the left edge of the element */
  onPress: (x: number) => void;
  onDrag: (x: number) => void;
  /** A finger that goes up or down scrolls the page: it counts once it goes sideways or is lifted in place */
  letsFingersScroll: boolean;
};

type OnElement = PointerEvent & { currentTarget: Element };

/** Handlers for an element along which something is dragged, also beyond its edges */
export function dragHandlers({ onPress, onDrag, letsFingersScroll }: Wishes) {
  let start:
    | { x: number; y: number; mayScroll: boolean; isDragging: boolean }
    | undefined;
  const xOf = (event: OnElement) =>
    event.clientX - event.currentTarget.getBoundingClientRect().left;
  const end = () => void (start = undefined);
  return {
    onPointerDown(event: OnElement) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const mayScroll = letsFingersScroll && event.pointerType === "touch";
      // Where a press glides, a hand that shakes must not end the glide.
      const isDragging = letsFingersScroll && !mayScroll;
      start = { x: event.clientX, y: event.clientY, mayScroll, isDragging };
      if (!mayScroll) onPress(xOf(event));
    },
    onPointerMove(event: OnElement) {
      if (!start || !event.isPrimary) return;
      const across = Math.abs(event.clientX - start.x);
      const down = Math.abs(event.clientY - start.y);
      if (start.mayScroll && !start.isDragging && down > Math.max(SLOP, across))
        return end();
      start.isDragging ||= across > SLOP;
      if (start.isDragging) onDrag(xOf(event));
    },
    onPointerUp(event: OnElement) {
      if (start?.mayScroll && !start.isDragging) onPress(xOf(event));
      end();
    },
    onPointerCancel: end,
  };
}
