"use client"

// Radix's Select/DropdownMenu/Popover set `disableOutsidePointerEvents: true`
// while open, and Dialog/Sheet defer their own outside-click decision to the
// next native "click" event (Radix's `deferPointerDownOutside`). The
// popper itself is NOT deferred, so it already closes on the preceding
// "pointerdown" — meaning by the time Dialog/Sheet's deferred check runs, the
// popper is already gone and a live DOM query for "is one open" always comes
// back empty. Snapshot it instead at the earliest possible moment: a
// capture-phase "pointerdown" listener runs before any of Radix's own
// bubble-phase handlers act on that same event, so the popper is still
// present in the DOM at that instant.
const NESTED_POPPER_SELECTOR =
  '[data-slot="select-content"][data-state="open"], [data-slot="dropdown-menu-content"][data-state="open"], [data-slot="dropdown-menu-sub-content"][data-state="open"], [data-slot="popover-content"][data-state="open"]'

declare global {
  interface Window {
    __nestedPopperPointerDownListenerAttached?: boolean
    __nestedPopperWasOpenAtPointerDown?: boolean
  }
}

if (typeof window !== "undefined" && !window.__nestedPopperPointerDownListenerAttached) {
  window.__nestedPopperPointerDownListenerAttached = true
  document.addEventListener(
    "pointerdown",
    () => {
      window.__nestedPopperWasOpenAtPointerDown = !!document.querySelector(NESTED_POPPER_SELECTOR)
    },
    true,
  )
}

export function wasNestedPopperOpenAtPointerDown() {
  return typeof window !== "undefined" && !!window.__nestedPopperWasOpenAtPointerDown
}
