import { For, Show } from "solid-js";
import { Formula } from "~/components/formula";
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

/** What can be typed into the fields of f and g */
export const Reference = () => (
  <>
    <p class="text-muted-foreground">
      <For each={text("referenceDescription").split("`")} keyed={false}>
        {(part, place) =>
          place % 2 ? (
            <code class="font-mono text-xs text-foreground">{part()}</code>
          ) : (
            <>{part()}</>
          )
        }
      </For>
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
  </>
);
