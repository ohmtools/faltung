/** The colour of a function's curve, before its name */
export const CurveMark = (props: { of: "f" | "g" }) => (
  <span
    aria-hidden="true"
    class={[
      "h-0.5 w-4 shrink-0 rounded-full",
      props.of === "f" ? "bg-kind-ue-border" : "bg-kind-pr-border",
    ]}
  />
);
