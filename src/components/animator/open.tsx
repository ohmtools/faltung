import { render } from "@solidjs/testing-library";
import { flush, lazy, Loading, Match, Switch } from "solid-js";
import { page } from "vitest/browser";

import { AppShell } from "~/components/ohmtools/app-shell";
import { Views } from "~/components/ohmtools/views";
import { AppContext, type AppState, createApp } from "~/state/app";
import { chooseLanguage } from "~/state/language";
import Animator from "./animator";

export const PHONE = [390, 844] as const;
export const WIDE = [1440, 900] as const;

/** The app in English without its other pages, t paused in the middle; the guide takes a while to load */
export function open() {
  chooseLanguage("en");
  history.replaceState(null, "", location.pathname + location.search);
  const Guide = lazy(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return { default: () => <p>The guide</p> };
  });
  let app!: AppState;
  render(() => {
    app = createApp();
    return (
      <AppContext value={app}>
        <AppShell locale="en" title="Convolution" brand="Convolution">
          <Views
            label="Pages"
            value="animator"
            views={[{ value: "animator", label: "Animator" }]}
            onValueChange={() => {}}
          />
          <Loading>
            <Switch>
              <Match when={app.page() === "animator"}>
                <Animator />
              </Match>
              <Match when={app.page() === "guide"}>
                <Guide />
              </Match>
            </Switch>
          </Loading>
        </AppShell>
      </AppContext>
    );
  });
  const change = (how: (app: AppState) => void) => {
    how(app);
    flush();
  };
  change(({ player }) => player.setT(0));
  return { app, change };
}

export const field = (name: RegExp | string) =>
  page.getByRole("textbox", { name });
