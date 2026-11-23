import Link from 'next/link';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';
export const buttonVariants = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-action text-elevated hover:bg-action-hover',
        secondary: 'border border-action bg-transparent text-ink hover:bg-line',
        ghost: 'text-secondary hover:bg-line/30',
        danger: 'bg-error text-elevated hover:opacity-90',
        contact:
          'min-h-0 border border-action bg-canvas px-6 py-2.5 text-xs uppercase tracking-widest text-ink hover:bg-line active:scale-95',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
);
export function Button({
  className,
  variant,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant }), className)} {...props} />;
}
export function ButtonLink({
  className,
  variant,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return <Link className={cn(buttonVariants({ variant }), className)} {...props} />;
}
export function IconButton({
  label,
  children,
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <Button variant="ghost" aria-label={label} title={label} {...props}>
      {children}
    </Button>
  );
}
export const controlClass =
  'min-h-11 w-full rounded-control border border-line-strong/50 bg-surface/60 px-3 py-2 text-base text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50';
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClass, className)} {...props} />;
}
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(controlClass, 'min-h-24', className)} {...props} />;
}
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlClass, 'w-auto', className)} {...props} />;
}
export function Field({
  label,
  children,
  hint,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full border border-line-strong/40 px-2.5 py-0.5 text-sm text-secondary',
        className,
      )}
    >
      {children}
    </span>
  );
}
export const Tag = Badge;
export function Container({
  children,
  className,
  reading = false,
  ...props
}: ComponentProps<'div'> & { reading?: boolean }) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-6',
        reading ? 'max-w-reading' : 'max-w-portfolio',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
export function Stack({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-6', className)} {...props} />;
}
export function Grid({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8', className)} {...props} />
  );
}
export function SectionHeading({ children, href }: { children: ReactNode; href?: string }) {
  return (
    <h2 className="section-title mb-6 font-cursive text-3xl font-normal tracking-wide text-ink">
      {href ? (
        <Link
          href={href}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          {children}
        </Link>
      ) : (
        children
      )}
    </h2>
  );
}
export function PageHeading({ children, subtitle }: { children: ReactNode; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h1 className="mb-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
        {children}
      </h1>
      {subtitle && (
        <p className="text-lg italic leading-relaxed text-secondary sm:text-xl">{subtitle}</p>
      )}
    </div>
  );
}
export function Separator({ className }: { className?: string }) {
  return <hr className={cn('my-8 border-line/50', className)} />;
}
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="my-8 border-y border-line/50 py-8">
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <div className="text-base leading-relaxed text-secondary">{children}</div>
    </div>
  );
}
export function ErrorState({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-control border border-error/40 p-4 text-error">
      {children}
    </div>
  );
}
export function LoadingState() {
  return (
    <p role="status" className="py-8 text-muted">
      Loading…
    </p>
  );
}
export function Skeleton() {
  return <div aria-label="Loading" className="h-24 bg-line/30 motion-safe:animate-pulse" />;
}
export function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-11 items-center justify-center rounded-full bg-ink font-cursive text-xl text-canvas"
    >
      {name
        .split(' ')
        .map((n) => n[0])
        .join('')}
    </span>
  );
}
export function Typography({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-base leading-relaxed', className)}>{children}</p>;
}
