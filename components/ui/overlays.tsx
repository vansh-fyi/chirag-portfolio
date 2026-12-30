'use client';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { X, Check } from 'lucide-react';
import { Button } from './primitives';
export function Dialog({
  open,
  onOpenChange,
  title,
  children,
  trigger,
  size = 'page',
  footer,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  children: ReactNode;
  trigger?: ReactNode;
  size?: 'page' | 'compact';
  /** Actions that stay in view while the content scrolls. */
  footer?: ReactNode;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-60 bg-overlay/60" />
        <DialogPrimitive.Content
          onOpenAutoFocus={() => {
            previousFocus.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
          }}
          onCloseAutoFocus={(event) => {
            if (previousFocus.current?.isConnected) {
              event.preventDefault();
              previousFocus.current.focus();
            }
          }}
          className={cn(
            'fixed z-70 mx-auto flex flex-col overflow-hidden rounded-xl bg-canvas p-4 shadow-xl sm:p-6',
            size === 'page'
              ? 'inset-4 max-w-5xl sm:inset-8'
              : 'inset-x-4 top-1/2 max-h-dialog max-w-lg -translate-y-1/2',
          )}
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <DialogPrimitive.Title className="text-xl font-bold">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" aria-label="Close dialog">
                <X size={18} />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <DialogPrimitive.Description className="sr-only">
            {title}. Press Escape to close.
          </DialogPrimitive.Description>
          <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1">{children}</div>
          {footer && (
            <div className="mt-4 flex justify-end border-t border-line/60 pt-4">{footer}</div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
const panelClass = {
  light: 'border-line bg-canvas p-4',
  dark: 'border-action-hover bg-ink p-1.5 text-elevated',
};
export function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  tone = 'light',
}: {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  tone?: keyof typeof panelClass;
}) {
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <PopoverPrimitive.Trigger asChild>{trigger}</PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          sideOffset={8}
          collisionPadding={12}
          align="start"
          onCloseAutoFocus={(e) => e.preventDefault()}
          className={cn(
            'z-80 max-h-96 max-w-[calc(100vw-1.5rem)] min-w-64 overflow-auto rounded-lg border shadow-xl',
            panelClass[tone],
          )}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
/** A dark panel beside the text cursor. Focus stays in the text. */
export function AnchoredPanel({
  open,
  getRect,
  onDismiss,
  children,
}: {
  open: boolean;
  getRect: () => DOMRect | null;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const anchor = useRef({ getBoundingClientRect: () => getRect() || new DOMRect() });
  return (
    <PopoverPrimitive.Root open={open}>
      <PopoverPrimitive.Anchor virtualRef={anchor} />
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          sideOffset={6}
          collisionPadding={12}
          align="start"
          updatePositionStrategy="always"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onPointerDownOutside={onDismiss}
          className={cn('z-80 max-h-80 overflow-auto rounded-lg border shadow-xl', panelClass.dark)}
        >
          {children}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={300}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            sideOffset={4}
            className="z-80 rounded bg-ink px-3 py-2 text-sm text-canvas"
          >
            {label}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
export type DropdownItem = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
};
export function Dropdown({
  trigger,
  items,
}: {
  trigger: ReactNode;
  items: (DropdownItem | false | null | undefined)[];
}) {
  return (
    <DropdownPrimitive.Root modal={false}>
      <DropdownPrimitive.Trigger asChild>{trigger}</DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className="z-80 min-w-52 rounded-lg border border-line bg-canvas p-1.5 shadow-xl"
        >
          {items
            .filter((item): item is DropdownItem => Boolean(item))
            .map((item) => (
              <DropdownPrimitive.Item
                key={item.label}
                onSelect={item.onSelect}
                disabled={item.disabled}
                className={cn(
                  'flex min-h-10 cursor-pointer items-center rounded-control px-3 text-sm outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-line/40',
                  item.danger && 'text-error',
                )}
              >
                {item.label}
              </DropdownPrimitive.Item>
            ))}
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}
export function Checkbox({
  id,
  checked,
  onCheckedChange,
  label,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <CheckboxPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="flex size-6 items-center justify-center rounded border border-line-strong focus-visible:outline-2 focus-visible:outline-focus"
      >
        <CheckboxPrimitive.Indicator>
          <Check size={16} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
