import { useGT } from "gt-react";
import { MessagesSquareIcon, QuoteIcon, Volume2Icon } from "lucide-react";
import {
  use,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEventHandler,
  type Ref,
  type RefObject,
} from "react";

import { GLASS_FIELD_FROST } from "~/liquidGlassTheme";
import { observeResize } from "~/lib/observeResize";
import {
  intersectSelectionRects,
  resolveSelectionToolbarMaxWidth,
  resolveSelectionToolbarPosition,
  selectionClipRects,
} from "~/lib/selectionActions";
import { cn } from "~/lib/utils";
import { GlassButtonGroup, GlassButtonGroupItem } from "../liquid-glass/glass-button-group";
import { HiddenThreadContext } from "./backgroundThread";

export type SelectionMenuPlacement = Omit<
  Parameters<typeof resolveSelectionToolbarPosition>[0],
  "viewport" | "size"
>;

type FramePlacement = {
  frameRef: RefObject<HTMLIFrameElement | null>;
  selection: { left: number; top: number; bottom: number };
};

export function AssistantSelectionMenu({
  ref,
  placement,
  onBlur,
  onKeyUp,
  citeButtonRef,
  tooLong,
  onCite,
  onAskInSideChat,
  onRead,
  dismiss,
}: Pick<ComponentProps<"div">, "onBlur" | "onKeyUp"> & {
  ref: RefObject<HTMLDivElement | null>;
  placement: SelectionMenuPlacement | FramePlacement;
  citeButtonRef?: Ref<HTMLButtonElement>;
  tooLong: boolean;
  onCite: MouseEventHandler<HTMLButtonElement> | undefined;
  onAskInSideChat: (() => void) | undefined;
  onRead?: (() => void) | undefined;
  dismiss: () => void;
}) {
  const hiddenThread = use(HiddenThreadContext);
  const gt = useGT();
  const [stacked, setStacked] = useState(false);
  const rowWidth = useRef(0);
  const frameRef = "frameRef" in placement ? placement.frameRef : null;
  const place = useEffectEvent(() => {
    const menu = ref.current;
    if (!menu) return;
    const view = menu.ownerDocument.defaultView ?? window;
    const viewport = { width: view.innerWidth, height: view.innerHeight };
    let target: SelectionMenuPlacement;
    let origin = { left: 0, top: 0 };
    let zoom = 1;
    if ("frameRef" in placement) {
      const frame = placement.frameRef.current;
      if (!frame || !frame.offsetWidth) return;
      // The frame reports unzoomed coordinates. Position in viewport pixels, then map back.
      const box = frame.getBoundingClientRect();
      origin = box;
      zoom = box.width / frame.offsetWidth || 1;
      target = {
        bounds: intersectSelectionRects(box, selectionClipRects(frame.parentElement)),
        selection: {
          top: box.top + placement.selection.top * zoom,
          bottom: box.top + placement.selection.bottom * zoom,
        },
        anchorLeft: box.left + placement.selection.left * zoom,
      };
    } else {
      target = { ...placement, release: onCite ? (placement.release ?? null) : null };
    }
    const maxWidth = resolveSelectionToolbarMaxWidth({ bounds: target.bounds, viewport }) / zoom;
    menu.style.maxWidth = stacked ? `${maxWidth}px` : "";
    if (!stacked) rowWidth.current = menu.offsetWidth;
    const fits = rowWidth.current <= maxWidth;
    if (fits === stacked) {
      setStacked(!fits);
      return;
    }
    const { x, y } = resolveSelectionToolbarPosition({
      ...target,
      viewport,
      size: { width: menu.offsetWidth * zoom, height: menu.offsetHeight * zoom },
    });
    const left = `${(x - origin.left) / zoom}px`;
    const top = `${(y - origin.top) / zoom}px`;
    if (menu.style.left === left && menu.style.top === top) return;
    menu.style.left = left;
    menu.style.top = top;
    menu.dispatchEvent(new Event("glass-measure"));
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures and positions the menu before paint as its actions and selection change
  useLayoutEffect(() => {
    place();
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- zoom changes the frame's layout width even when the selection stays the same
  useLayoutEffect(() => {
    const frame = frameRef?.current;
    if (frame) return observeResize(frame, () => place());
  }, [frameRef]);

  const menu = (
    <GlassButtonGroup
      ref={ref}
      onBlur={onBlur}
      onKeyUp={onKeyUp}
      size="sm"
      material="clear"
      orientation={stacked ? "vertical" : "horizontal"}
      {...(hiddenThread && { live: false })}
      blur={GLASS_FIELD_FROST.blur}
      tabIndex={-1}
      aria-label={gt`Selection actions`}
      className={cn(
        "z-50 w-max",
        frameRef ? "absolute pointer-events-auto" : "fixed",
        stacked &&
          "[&>button]:h-auto [&>button]:min-h-7 [&>button]:justify-start [&>button]:whitespace-normal [&>button]:wrap-anywhere",
      )}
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
  if (!frameRef) return menu;
  // The glass paints past its buttons. Keep that extra canvas out of the preview's scroll range.
  return (
    <div data-glass-scaled className="pointer-events-none absolute inset-0 overflow-x-clip">
      {menu}
    </div>
  );
}
