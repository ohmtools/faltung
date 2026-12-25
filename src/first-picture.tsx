import {
  ChevronDown,
  ImageDown,
  Link,
  Pause,
  Pencil,
  Play,
  Settings,
  SkipBack,
  StepBack,
  StepForward,
} from "@lucide/solid";
import { Dynamic } from "@solidjs/web";
import { For } from "solid-js";

import { CurveMark } from "~/components/animator/curve-mark";
import { Brand } from "~/components/brand";
import { PictureText, ShellPicture } from "~/components/ohmtools/shell-picture";
import { Button } from "~/components/ui/button";
import { WORDS } from "~/lib/ohmtools/words";
import { de } from "~/lib/texts/de";
import { en } from "~/lib/texts/en";

type Texts = { [Key in keyof typeof de]: (typeof de)[Key] extends string ? Key : never };

const Text = (props: { of: Texts[keyof Texts] }) => (
  <PictureText de={de[props.of]} en={en[props.of]} />
);

const Icon = (props: { of: typeof Link }) => (
  <Button variant="ghost" size="icon" class="narrow:size-10">
    <Dynamic component={props.of} />
  </Button>
);

const PlayButton = (props: { class: string }) => (
  <Button class={props.class}>
    <Pause class="motion-reduce:hidden" />
    <span class="motion-reduce:hidden">
      <Text of="pause" />
    </span>
    <Play class="hidden motion-reduce:block" />
    <span class="hidden motion-reduce:block">
      <Text of="play" />
    </span>
  </Button>
);

const Speed = () => (
  <div class="flex h-9 w-20 shrink-0 items-center justify-between rounded-md border border-input px-2.5 shadow-xs narrow:h-10 dark:bg-input/30">
    1×
    <ChevronDown class="size-4 text-muted-foreground" />
  </div>
);

const PlayerInRows = () => (
  <div class="-order-1 flex flex-col gap-3 compact:hidden">
    <div class="h-5" />
    <div class="h-11 rounded-md border border-input" />
    <div class="flex items-center gap-1">
      <Icon of={SkipBack} />
      <Icon of={StepBack} />
      <PlayButton class="h-10 flex-1" />
      <Icon of={StepForward} />
      <Speed />
    </div>
  </div>
);

const PlayerInARow = () => (
  <div class="flex items-center gap-4 border-t px-6 py-4 narrow:hidden short:py-2.5">
    <PlayButton class="min-w-30" />
    <div class="flex">
      <For each={[SkipBack, StepBack, StepForward]}>{(icon) => <Icon of={icon} />}</For>
    </div>
    <div class="h-11 flex-1" />
    <Speed />
  </div>
);

const Functions = () => (
  <div class="border-b px-4 py-2.5 compact:px-6 wide:py-4">
    <div class="hidden h-9 wide:block" />
    <div class="flex items-center justify-between gap-3 wide:hidden">
      {/* Without the names of the functions, which would load a font before the app's code */}
      <div class="flex flex-col gap-1">
        <For each={["f", "g"] as const}>
          {(name) => (
            <div class="flex h-4 items-center">
              <CurveMark of={name} />
            </div>
          )}
        </For>
      </div>
      <Button variant="outline" class="narrow:h-10">
        <Pencil />
        <PictureText de={WORDS.de.edit} en={WORDS.en.edit} />
      </Button>
    </div>
  </div>
);

/** The animator without what depends on the address, stored things or measuring */
export const FirstPicture = () => (
  <ShellPicture
    brand={<Brand />}
    actions={
      <>
        <Button variant="outline" class="hidden wide:inline-flex">
          <Text of="examples" />
          <ChevronDown class="text-muted-foreground" />
        </Button>
        <For each={[Link, ImageDown, Settings]}>{(icon) => <Icon of={icon} />}</For>
      </>
    }
    views={[
      { value: "animator", label: () => <Text of="pageAnimator" /> },
      { value: "guide", label: () => <Text of="pageGuide" /> },
      { value: "properties", label: () => <Text of="pageProperties" /> },
    ]}
    controls={<PlayerInRows />}
  >
    <div class="flex flex-1 flex-col justify-between">
      <Functions />
      <PlayerInARow />
    </div>
  </ShellPicture>
);
