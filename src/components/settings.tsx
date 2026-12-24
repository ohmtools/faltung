import { Info, Settings2 } from "@lucide/solid";
import { useContext } from "solid-js";

import { Area } from "~/components/ohmtools/area";
import { GitHubLink } from "~/components/ohmtools/github-link";
import { LanguageTabs } from "~/components/ohmtools/language-tabs";
import { LANGUAGES } from "~/lib/language";
import { languageName } from "~/lib/ohmtools/language-name";
import { AppContext } from "~/state/app";
import { chooseLanguage, language, text } from "~/state/language";

import { Brand } from "./brand";

const VERSION = `v${__APP_VERSION__}`;

const General = () => (
  <div class="flex flex-col gap-2 py-6">
    <LanguageTabs
      label={text("language")}
      locales={LANGUAGES}
      value={language()}
      onValueChange={chooseLanguage}
    />
    <p class="text-xs text-muted-foreground">{text("themeHint")}</p>
  </div>
);

const About = () => (
  <div class="flex flex-col gap-2 py-6">
    <div class="flex items-center gap-2">
      <Brand />
      <span class="font-mono text-xs text-muted-foreground">{VERSION}</span>
      <GitHubLink href="https://github.com/ohmtools/faltung" label={text("sourceCode")} />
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
          note: <span class="font-mono">{VERSION}</span>,
          content: About,
        },
      ]}
    />
  );
}
