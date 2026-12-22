"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ActionMenuItem =
  | {
      type?: "item";
      label: string;
      icon?: ComponentType<{ className?: string }>;
      media?: ReactNode;
      shortcut?: string;
      description?: string;
      checked?: boolean;
      destructive?: boolean;
      disabled?: boolean;
      onSelect?: () => void;
    }
  | { type: "label"; label: string }
  | { type: "separator" };

export interface ActionMenuTriggerProps {
  ref: Ref<HTMLButtonElement>;
  type: "button";
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string | undefined;
  "aria-label"?: string;
  "data-state": "open" | "closed";
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface ActionMenuProps {
  items: ActionMenuItem[];
  label: string;
  align?: "start" | "end";
  className?: string;
  children: (trigger: ActionMenuTriggerProps) => ReactNode;
}

const GAP = 6;
const EDGE = 8;
const ITEM_SELECTOR = '[role^="menuitem"]:not([aria-disabled="true"])';

function ActionMenu({
  items,
  label,
  align = "end",
  className,
  children,
}: ActionMenuProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    side: "top" | "bottom";
  } | null>(null);
  const focusOnOpen = useRef<"first" | "last">("first");
  const reduceMotion = useReducedMotion();

  const close = useCallback((returnFocus = true) => {
    setIsOpen(false);
    setPosition(null);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  const open = (focus: "first" | "last" = "first") => {
    focusOnOpen.current = focus;
    setIsOpen(true);
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    const trigger = triggerRef.current?.getBoundingClientRect();
    const menu = menuRef.current;
    if (!trigger || !menu) return;
    const { offsetWidth: width, offsetHeight: height } = menu;
    const fitsBelow =
      trigger.bottom + GAP + height <= window.innerHeight - EDGE;
    const fitsAbove = trigger.top - GAP - height >= EDGE;
    const side = fitsBelow || !fitsAbove ? "bottom" : "top";
    const preferredLeft =
      align === "end" ? trigger.right - width : trigger.left;
    setPosition({
      side,
      top:
        side === "bottom" ? trigger.bottom + GAP : trigger.top - GAP - height,
      left: Math.min(
        Math.max(preferredLeft, EDGE),
        window.innerWidth - width - EDGE,
      ),
    });
  }, [isOpen, align]);

  useEffect(() => {
    if (!position) return;
    const menuItems =
      menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR);
    const target =
      focusOnOpen.current === "first"
        ? menuItems?.[0]
        : menuItems?.[menuItems.length - 1];
    target?.focus({ preventScroll: true });
  }, [position]);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      )
        return;
      close(false);
    };
    const onScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      close(false);
    };
    const onResize = () => close(false);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [isOpen, close]);

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open(event.key === "ArrowDown" ? "first" : "last");
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const menuItems = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? [],
    );
    const index = menuItems.indexOf(document.activeElement as HTMLElement);
    const focusAt = (next: number) =>
      menuItems[(next + menuItems.length) % menuItems.length]?.focus();

    if (event.key === "ArrowDown") focusAt(index + 1);
    else if (event.key === "ArrowUp") focusAt(index - 1);
    else if (event.key === "Home") focusAt(0);
    else if (event.key === "End") focusAt(menuItems.length - 1);
    else if (event.key === "Escape") close();
    else if (event.key === "Tab") close(false);
    else if (event.key.length === 1 && /\S/.test(event.key)) {
      const letter = event.key.toLowerCase();
      const ordered = [
        ...menuItems.slice(index + 1),
        ...menuItems.slice(0, index + 1),
      ];
      ordered
        .find((item) =>
          item.textContent?.trim().toLowerCase().startsWith(letter),
        )
        ?.focus();
    } else return;
    if (event.key !== "Tab") event.preventDefault();
  };

  const select = (
    item: Extract<ActionMenuItem, { label: string; type?: "item" }>,
  ) => {
    if (item.disabled) return;
    close();
    item.onSelect?.();
  };

  const trigger: ActionMenuTriggerProps = {
    ref: triggerRef,
    type: "button",
    "aria-haspopup": "menu",
    "aria-expanded": isOpen,
    "aria-controls": isOpen ? menuId : undefined,
    "data-state": isOpen ? "open" : "closed",
    onClick: () => (isOpen ? close() : open()),
    onKeyDown: onTriggerKeyDown,
  };

  const offset = position?.side === "top" ? 4 : -4;

  return (
    <>
      {children(trigger)}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                id={menuId}
                role="menu"
                aria-label={label}
                tabIndex={-1}
                onKeyDown={onMenuKeyDown}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.97, y: offset }
                }
                animate={{ opacity: position ? 1 : 0, scale: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.97, y: offset }
                }
                transition={{ duration: 0.14, ease: "easeOut" }}
                style={{
                  top: position?.top ?? 0,
                  left: position?.left ?? 0,
                  transformOrigin: `${align === "end" ? "right" : "left"} ${position?.side === "top" ? "bottom" : "top"}`,
                }}
                className={cn(
                  "fixed z-50 min-w-52 rounded-xl border bg-popover p-1 text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25),0_2px_6px_-2px_rgb(0_0_0/0.08)] outline-none",
                  !position && "pointer-events-none",
                  className,
                )}
              >
                {items.map((item, index) => {
                  if (item.type === "separator") {
                    return (
                      <div
                        key={`separator-${index}`}
                        role="separator"
                        className="-mx-1 my-1 h-px bg-border"
                      />
                    );
                  }
                  if (item.type === "label") {
                    return (
                      <div
                        key={`label-${item.label}`}
                        className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted-foreground"
                      >
                        {item.label}
                      </div>
                    );
                  }
                  const Icon = item.icon;
                  const isCheckable = item.checked !== undefined;
                  return (
                    <div
                      key={item.label}
                      role={isCheckable ? "menuitemcheckbox" : "menuitem"}
                      aria-checked={isCheckable ? item.checked : undefined}
                      aria-disabled={item.disabled || undefined}
                      tabIndex={-1}
                      onClick={() => select(item)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        select(item);
                      }}
                      onPointerMove={(event) =>
                        !item.disabled &&
                        event.currentTarget.focus({ preventScroll: true })
                      }
                      className={cn(
                        "flex cursor-default select-none items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground",
                        item.destructive &&
                          "text-destructive focus:bg-destructive/10 focus:text-destructive",
                        item.disabled && "pointer-events-none opacity-50",
                      )}
                    >
                      {item.media ??
                        (Icon && (
                          <Icon
                            className={cn(
                              "size-4 shrink-0",
                              !item.destructive && "text-muted-foreground",
                            )}
                          />
                        ))}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.description && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {item.description}
                          </span>
                        )}
                      </span>
                      {item.shortcut && (
                        <kbd className="ml-3 font-sans text-xs tracking-widest text-muted-foreground">
                          {item.shortcut}
                        </kbd>
                      )}
                      {isCheckable && (
                        <Check
                          className={cn(
                            "ml-2 size-4 shrink-0 text-primary dark:text-[color-mix(in_oklab,var(--color-primary),white_30%)]",
                            !item.checked && "invisible",
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

export { ActionMenu };
