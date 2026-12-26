import { useGT } from "gt-react";
import { MessagesSquareIcon, QuoteIcon, Volume2Icon } from "lucide-react";
import { GLASS_FIELD_FROST } from "~/liquidGlassTheme";
import { cn } from "~/lib/utils";
import { GlassButtonGroup, GlassButtonGroupItem } from "../liquid-glass/glass-button-group";
import { use, type ComponentPropsWithRef, type MouseEventHandler, type Ref } from "react";
import { HiddenThreadContext } from "./backgroundThread";

export function AssistantSelectionMenu({
  ref,
  stacked = false,
  className = "fixed",
  onBlur,
  onKeyUp,
  citeButtonRef,
  tooLong,
  onCite,
  onAskInSideChat,
  onRead,
  dismiss,
}: Pick<ComponentPropsWithRef<"div">, "ref" | "className" | "onBlur" | "onKeyUp"> & {
  stacked?: boolean;
  citeButtonRef?: Ref<HTMLButtonElement>;
  tooLong: boolean;
  onCite: MouseEventHandler<HTMLButtonElement> | undefined;
  onAskInSideChat: (() => void) | undefined;
  onRead?: (() => void) | undefined;
  dismiss: () => void;
}) {
  const hiddenThread = use(HiddenThreadContext);
  const gt = useGT();
  return (
    <GlassButtonGroup
      ref={ref ?? null}
      onBlur={onBlur}
      onKeyUp={onKeyUp}
      size="sm"
      material="clear"
      orientation={stacked ? "vertical" : "horizontal"}
      {...(hiddenThread && { live: false })}
      blur={GLASS_FIELD_FROST.blur}
      tabIndex={-1}
      aria-label={gt`Selection actions`}
      className={cn(className, "z-50", stacked && "[&>button]:justify-start")}
      onPointerDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          dismiss();
        }
      }}
    >
      {onCite ? (
        <GlassButtonGroupItem
          ref={citeButtonRef ?? null}
          focusableWhenDisabled={false}
          disabled={tooLong}
          data-assistant-cite-action={hiddenThread ? undefined : tooLong ? "disabled" : "enabled"}
          aria-label={tooLong ? gt`Selection is too long to cite` : gt`Cite selection in composer`}
          onClick={onCite}
        >
          <QuoteIcon aria-hidden="true" />
          {tooLong
            ? gt`Shorten selection`
            : gt({ context: "verb, button that quotes the selected text" })`Cite`}
        </GlassButtonGroupItem>
      ) : null}
      {onAskInSideChat ? (
        <GlassButtonGroupItem
          focusableWhenDisabled={false}
          disabled={tooLong}
          onClick={onAskInSideChat}
        >
          <MessagesSquareIcon aria-hidden="true" />
          {gt`Ask in side chat`}
        </GlassButtonGroupItem>
      ) : null}
      {onRead ? (
        <GlassButtonGroupItem onClick={onRead}>
          <Volume2Icon aria-hidden="true" />
          {gt`Read from here`}
        </GlassButtonGroupItem>
      ) : null}
    </GlassButtonGroup>
  );
}
