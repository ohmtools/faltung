import { ImageDown, Link, Settings } from "@lucide/solid";
import { writeClipboard } from "@solid-primitives/clipboard";
import { Match, Show, Switch, useContext } from "solid-js";

import { IconButton } from "~/components/ohmtools/icon-button";
import { GuideContext } from "~/components/guide/guide-state";
import { savePicture } from "~/components/plot";
import { linkOf } from "~/lib/link";
import { createStep } from "~/lib/ohmtools/steps";
import { toast } from "~/lib/ohmtools/toasts";
import { AppContext } from "~/state/app";
import { inLanguage, text } from "~/state/language";

import { ExamplesMenu } from "./examples-menu";

async function copy(link: string) {
  try {
    await writeClipboard(link);
  } catch {
    prompt(text("linkPrompt"), link);
    return;
  }
  toast.success(text("linkCopied"), { description: text("linkCopiedText") });
}

const ACTION = { variant: "ghost", class: "narrow:size-10" } as const;

function OfTheAnimator() {
  const { functions, show } = useContext(AppContext);
  const step = createStep();
  const copyLink = () =>
    copy(new URL(linkOf(functions.fields()), location.href).href);
  return (
    <>
      <Show when={step() === "wide"}>
        <ExamplesMenu
          label={text("examples")}
          picked={functions.example()}
          onPick={show}
        />
      </Show>
      <IconButton {...ACTION} name={text("copyLink")} onClick={copyLink}>
        <Link />
      </IconButton>
      <IconButton {...ACTION} name={text("savePngTip")} onClick={savePicture}>
        <ImageDown />
      </IconButton>
    </>
  );
}

function OfTheGuide() {
  const guide = useContext(GuideContext);
  const step = createStep();
  return (
    <Show when={step() !== "narrow"}>
      <ExamplesMenu
        label={text("example", { name: inLanguage(guide.example().name) })}
        picked={guide.example()}
        onPick={guide.show}
      />
    </Show>
  );
}

export function HeaderActions() {
  const { page, settings } = useContext(AppContext);
  return (
    <>
      <Switch>
        <Match when={page() === "animator"}>
          <OfTheAnimator />
        </Match>
        <Match when={page() === "guide"}>
          <OfTheGuide />
        </Match>
      </Switch>
      <IconButton {...ACTION} name={text("settings")} onClick={settings.toggle}>
        <Settings />
      </IconButton>
    </>
  );
}
