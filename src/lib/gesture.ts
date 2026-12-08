export type GestureHandlers = {
  onTap: () => void;
  onSwipe: (direction: "next" | "prev") => void;
};

type Start = { x: number; y: number; time: number; pointerType: string };

const SWIPE_MIN = 56;
const TAP_MAX = 12;
const TAP_MS = 500;
const GESTURE_MS = 900;

export function attachTapSwipe(
  target: HTMLElement | Document,
  handlers: GestureHandlers,
  isBlocked?: (event: Event) => boolean,
) {
  let start: Start | null = null;

  const onDown = (event: Event) => {
    const e = event as PointerEvent;
    if (typeof e.button === "number" && e.button !== 0) {
      start = null;
      return;
    }
    start = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      pointerType: e.pointerType || "mouse",
    };
  };

  const onUp = (event: Event) => {
    if (!start) return;
    const e = event as PointerEvent;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const elapsed = Date.now() - start.time;
    const pointerType = start.pointerType;
    start = null;
    if (elapsed > GESTURE_MS) return;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (
      (pointerType === "touch" || pointerType === "pen") &&
      absX > SWIPE_MIN &&
      absX > absY * 1.4
    ) {
      if (isBlocked?.(event)) return;
      handlers.onSwipe(dx < 0 ? "next" : "prev");
      return;
    }

    if (absX < TAP_MAX && absY < TAP_MAX && elapsed < TAP_MS) {
      if (isBlocked?.(event)) return;
      handlers.onTap();
    }
  };

  const onCancel = () => {
    start = null;
  };

  target.addEventListener("pointerdown", onDown as EventListener);
  target.addEventListener("pointerup", onUp as EventListener);
  target.addEventListener("pointercancel", onCancel);

  return () => {
    target.removeEventListener("pointerdown", onDown as EventListener);
    target.removeEventListener("pointerup", onUp as EventListener);
    target.removeEventListener("pointercancel", onCancel);
  };
}

export function isInteractiveTarget(event: Event) {
  const node = event.target;
  if (!(node instanceof Element)) return false;
  return Boolean(
    node.closest(
      "button, a, input, textarea, select, [role='slider'], [data-no-gesture]",
    ),
  );
}
