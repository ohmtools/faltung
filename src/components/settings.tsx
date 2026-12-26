import { Download, Info, Settings2 } from "@lucide/solid";
import { Show, useContext } from "solid-js";

import { Area } from "~/components/ohmtools/area";
import { GitHubLink } from "~/components/ohmtools/github-link";
import { LanguageTabs } from "~/components/ohmtools/language-tabs";
import { Button } from "~/components/ui/button";
import {
  install,
  isInstalledByHand,
  isOffered,
} from "~/lib/ohmtools/installing";
import { LANGUAGES } from "~/lib/ohmtools/language";
import { languageName } from "~/lib/ohmtools/language-name";
import { AppContext } from "~/state/app";
import { chooseLanguage, language, text } from "~/state/language";

import { version } from "../../package.json";
import { Brand } from "./brand";

const Installing = () => (
  <div class="flex flex-col items-start gap-2 py-6 narrow:py-4">
    <h4 class="text-base font-semibold">{text("installTitle")}</h4>
    <p>{text("installDescription")}</p>
    <Show
      when={isOffered()}
      fallback={
        <ol class="list-decimal pl-5">
          <li>{text("iosStep1")}</li>
          <li>{text("iosStep2")}</li>
        </ol>
      }
    >
      <Button variant="outline" class="narrow:h-10" onClick={install}>
        <Download />
        {text("installApp")}
      </Button>
    </Show>
  </div>
);

const General = () => (
  <>
    <div class="flex flex-col gap-2 py-6 narrow:py-4">
      <LanguageTabs
        label={text("language")}
        locales={LANGUAGES}
        value={language()}
        onValueChange={chooseLanguage}
      />
      <p class="text-xs text-muted-foreground">{text("themeHint")}</p>
    </div>
    <Show when={isOffered() || isInstalledByHand()}>
      <Installing />
    </Show>
  </>
);

const About = () => (
  <div class="flex flex-col gap-2 py-6 narrow:py-4">
    <div class="flex items-center gap-2">
      <Brand />
      <span class="font-mono text-xs text-muted-foreground">{`v${version}`}</span>
      <GitHubLink
        href="https://github.com/ohmtools/faltung"
        label={text("sourceCode")}
      />
    </div>
    <p>{text("footerNote")}</p>
    <p class="text-xs text-muted-foreground">{text("credits")}</p>
  </div>
);

export function Settings() {
  const { settings } = useContext(AppContext);
  return (
    <Area
      {...settings.area}
      title={text("settings")}
      sections={[
        {
          value: "general",
          icon: Settings2,
          label: text("settingsGeneral"),
          note: languageName(language()),
          content: General,
        },
        {
          value: "about",
          icon: Info,
          label: text("about"),
          note: <span class="font-mono">{`v${version}`}</span>,
          content: About,
        },
      ]}
    />
  );
}
