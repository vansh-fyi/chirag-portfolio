'use client';
import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { controlClass } from './primitives';
/** A textarea exactly as tall as its text. */
export function AutoTextarea({ className, value, ...props }: ComponentProps<'textarea'>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const fit = () => {
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
    };
    fit();
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width) return;
      width = element.clientWidth;
      fit();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      className={cn(controlClass, 'resize-none overflow-hidden', className)}
      {...props}
    />
  );
}
