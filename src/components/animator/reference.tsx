import { For, Show } from "solid-js";
import { Formula, MathText } from "~/components/formula";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { REFERENCE } from "~/lib/texts/reference";
import { inLanguage, text } from "~/state/language";

/** What can be typed into the fields of f and g. It has the focus itself, so that the keyboard can scroll it. */
export const Reference = () => (
  <div
    role="group"
    aria-label={text("referenceTitle")}
    tabindex="0"
    class="flex shrink-0 flex-col gap-4 rounded-sm"
  >
    <p class="text-muted-foreground">
      <MathText text={text("referenceDescription")} />
    </p>
    <Table class="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead class="w-2/5 pl-0">{text("referenceInput")}</TableHead>
          <TableHead class="pr-0">{text("referenceMeaning")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <For each={REFERENCE}>
          {(row) => (
            <TableRow class="hover:bg-transparent">
              <TableCell class="pl-0 align-top font-mono text-xs/5 wrap-anywhere whitespace-normal">
                {row.input}
              </TableCell>
              <TableCell class="pr-0 whitespace-normal">
                <p>{inLanguage(row.text)}</p>
                <Show when={row.formula}>
                  {(formula) => (
                    <p class="pt-1">
                      <Formula tex={formula()} source={formula()} />
                    </p>
                  )}
                </Show>
              </TableCell>
            </TableRow>
          )}
        </For>
      </TableBody>
    </Table>
  </div>
);
