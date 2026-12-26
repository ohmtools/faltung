import { makeWebShare } from "@solid-primitives/share";

import { QUERIES } from "~/lib/ohmtools/steps";

/** The canvas has no ground of its own: the page shows through */
function onItsGround(plot: HTMLCanvasElement) {
  const picture = new OffscreenCanvas(plot.width, plot.height);
  const context = picture.getContext("2d")!;
  context.fillStyle = getComputedStyle(plot).getPropertyValue("--background");
  context.fillRect(0, 0, plot.width, plot.height);
  context.drawImage(plot, 0, 0);
  return picture.convertToBlob({ type: "image/png" });
}

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

const share = makeWebShare();

/** The plot on the page as it is seen: to the system's share sheet on touch devices that have one, else a download */
export async function savePicture() {
  const plot = document.querySelector<HTMLCanvasElement>(
    "canvas[data-slot=plot]",
  );
  if (!plot) return;
  const file = new File([await onItsGround(plot)], "faltung.png", {
    type: "image/png",
  });
  if (!matchMedia(QUERIES.coarse).matches) return download(file);
  try {
    await share({ files: [file] });
  } catch (error) {
    // Closed, or still open from the press before
    const isShown =
      error instanceof DOMException &&
      ["AbortError", "InvalidStateError"].includes(error.name);
    if (!isShown) download(file);
  }
}
