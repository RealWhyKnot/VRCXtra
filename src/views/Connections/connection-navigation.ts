import { useTemplateRef, watch, type ShallowRef } from "vue";
import type { Snapshot } from "./connections";

export function navigateRows(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const list = event.currentTarget;
  if (!(list instanceof HTMLElement) || !(event.target instanceof HTMLButtonElement)) return;
  const isHorizontal = list.hasAttribute("data-horizontal");
  const next = isHorizontal ? "ArrowRight" : "ArrowDown";
  const previous = isHorizontal ? "ArrowLeft" : "ArrowUp";
  if (![next, previous, "Home", "End"].includes(event.key)) return;
  const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  const index = buttons.indexOf(event.target);
  if (index < 0) return;
  event.preventDefault();
  const destination = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : index + (event.key === next ? 1 : -1);
  buttons[destination]?.focus();
}

export type Position = { offset: number; anchor: string; keyboard: boolean };

export function useConnectionNavigation(snapshot: ShallowRef<Snapshot | null>) {
  const root = useTemplateRef<HTMLElement>("connectionsRoot");
  let destination: { catalog: boolean; position: Position } | null = null;
  let catalogPosition: Position | null = null;
  let reveal: "keyboard" | "pointer" | null = null;

  function pane(isCatalog: boolean) {
    return root.value?.querySelector<HTMLElement>(isCatalog ? "[data-catalog]" : "[data-history]");
  }

  function capture(isCatalog = false): Position {
    const element = pane(isCatalog);
    const active = element?.querySelector<HTMLElement>(":focus");
    return { offset: element?.scrollTop ?? 0, anchor: active?.dataset["anchor"] ?? "", keyboard: active?.matches(":focus-visible") === true };
  }

  function enter(isCatalog = false) {
    reveal = null;
    const position = capture(isCatalog);
    if (isCatalog) catalogPosition = position;
    destination = { catalog: false, position: { offset: 0, anchor: "", keyboard: position.keyboard } };
    return position;
  }

  function restore(position?: Position) {
    reveal = null;
    const target = position ?? catalogPosition;
    destination = target ? { catalog: !position, position: target } : null;
  }

  function clear() {
    destination = null;
    catalogPosition = null;
    reveal = null;
  }

  function showRows() {
    reveal = capture().keyboard ? "keyboard" : "pointer";
  }

  function revealRows() {
    const target = pane(false);
    const first = target?.querySelector<HTMLElement>("[data-evidence] > :first-child");
    const isKeyboard = reveal === "keyboard";
    reveal = null;
    if (!target || !first) return;
    const row = first.getBoundingClientRect();
    const area = target.getBoundingClientRect();
    if (row.top >= area.top && row.bottom <= area.bottom) return;
    const tab = target.querySelector<HTMLElement>("[data-tab][aria-pressed=true]");
    if (isKeyboard) tab?.focus({ preventScroll: true });
    target.querySelector<HTMLElement>("[data-controls]")?.scrollIntoView({ block: "start" });
    first.scrollIntoView({ block: "nearest" });
  }

  function goToDestination() {
    if (!destination) return;
    const { catalog, position } = destination;
    destination = null;
    const target = pane(catalog);
    if (!target) return;
    target.scrollTop = position.offset;
    if (!position.keyboard) return;
    const anchor = position.anchor
      ? Array.from(target.querySelectorAll<HTMLElement>("[data-anchor]")).find((element) => element.dataset["anchor"] === position.anchor)
      : null;
    const button = anchor ?? target.querySelector<HTMLElement>("button:not(:disabled):not([hidden])");
    const focus = button?.getClientRects().length ? button : target.querySelector<HTMLElement>(".x-link");
    focus?.focus({ preventScroll: true });
    focus?.scrollIntoView({ block: "nearest" });
  }

  watch(
    snapshot,
    (result) => {
      if (!result) return;
      goToDestination();
      if (reveal) revealRows();
    },
    { flush: "post" }
  );

  return { enter, restore, clear, showRows };
}
