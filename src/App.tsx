import { registerSW } from "virtual:pwa-register";
import { createEffect, lazy, Loading, Match, Switch } from "solid-js";

import Animator from "~/components/animator/animator";
import { Brand } from "~/components/brand";
import { createGuide, GuideContext } from "~/components/guide/guide-state";
import { HeaderActions } from "~/components/header-actions";
import { AppShell } from "~/components/ohmtools/app-shell";
import { Views } from "~/components/ohmtools/views";
import { Settings } from "~/components/settings";
import { followColorScheme } from "~/lib/ohmtools/color-scheme";
import { catchOffer } from "~/lib/ohmtools/installing";
import { untilLoaded } from "~/lib/ohmtools/late";
import { keepOffline } from "~/lib/ohmtools/updates";
import { AppContext, createApp, type Page } from "~/state/app";
import { language, text } from "~/state/language";

import "./App.css";

const Guide = lazy(() => untilLoaded(() => import("~/components/guide/guide")));
const Properties = lazy(() =>
  untilLoaded(() => import("~/components/properties/properties")),
);

followColorScheme();
catchOffer();
keepOffline(registerSW, text);

export default function App() {
  const app = createApp();
  const { page, setPage, showInAnimator } = app;
  createEffect(language, (language) => {
    document.documentElement.lang = language;
  });
  return (
    <AppContext value={app}>
      <GuideContext value={createGuide()}>
        <AppShell
          locale={language()}
          title="Faltung"
          brand={<Brand />}
          actions={<HeaderActions />}
        >
          <Views
            label={text("pagesLabel")}
            views={[
              { value: "animator", label: text("pageAnimator") },
              { value: "guide", label: text("pageGuide") },
              { value: "properties", label: text("pageProperties") },
            ]}
            value={page()}
            onValueChange={(page) => setPage(page as Page)}
          />
          <Loading on={page()}>
            <Switch>
              <Match when={page() === "animator"}>
                <Animator />
              </Match>
              <Match when={page() === "guide"}>
                <Guide onShowInAnimator={showInAnimator} />
              </Match>
              <Match when={page() === "properties"}>
                <Properties onShowInAnimator={showInAnimator} />
              </Match>
            </Switch>
          </Loading>
          <Settings />
        </AppShell>
      </GuideContext>
    </AppContext>
  );
}
