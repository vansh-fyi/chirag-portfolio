'use client';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { introMotion } from '@/design-system/motion';
let visited = false;
export function SplashIntro() {
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null),
    nameRef = useRef<HTMLSpanElement>(null),
    textRef = useRef<SVGTextElement>(null),
    maskRef = useRef<SVGRectElement>(null),
    penRef = useRef<SVGGElement>(null);
  const skip = useRef<() => void>(() => setVisible(false));
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (visited) return;
    if (reduced.matches) {
      visited = true;
      return;
    }
    gsap.set(root.current, { display: 'flex' });
    let cancelled = false,
      finished = false;
    let timeline: gsap.core.Timeline | undefined;
    let exit: gsap.core.Tween | undefined;
    let entrance: gsap.core.Tween | undefined;
    const dismiss = (instant = false) => {
      if (finished) return;
      finished = true;
      window.removeEventListener('keydown', key);
      visited = true;
      timeline?.kill();
      if (instant) {
        setVisible(false);
        return;
      }
      exit = gsap.to(root.current, {
        opacity: 0,
        y: -15,
        duration: introMotion.exit,
        ease: 'power2.inOut',
        onComplete: () => {
          setVisible(false);
          entrance = gsap.from('.hero-section, .section-title, .work-card', {
            opacity: 0,
            y: 16,
            duration: introMotion.entrance,
            stagger: introMotion.stagger,
            ease: 'power2.out',
            clearProps: 'all',
          });
        },
      });
    };
    skip.current = () => dismiss();
    const key = (e: KeyboardEvent) => {
      if (['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        dismiss();
      } else if (e.key === 'Tab') {
        dismiss(true);
      }
    };
    const motion = () => {
      if (reduced.matches) dismiss(true);
    };
    window.addEventListener('keydown', key);
    reduced.addEventListener('change', motion);
    const failsafe = window.setTimeout(() => dismiss(true), introMotion.failSafeMs);
    void document.fonts.ready.then(() => {
      if (cancelled || finished) return;
      const box = textRef.current!.getBBox(),
        startX = box.x,
        endX = box.x + box.width + 6;
      const stroke = { x: startX },
        lift = { p: 0 };
      const move = (x: number, y: number, angle: number) =>
        penRef.current?.setAttribute('transform', `translate(${x}, ${y}) rotate(${angle})`);
      move(startX, 54, 40);
      timeline = gsap.timeline();
      const name = 'Chirag Mohan';
      for (let i = 1; i <= name.length; i++)
        timeline.call(
          () => {
            if (nameRef.current) nameRef.current.textContent = name.slice(0, i);
          },
          [],
          i * introMotion.character,
        );
      timeline.to(
        penRef.current,
        { opacity: 1, duration: introMotion.penEntry, ease: 'power2.out' },
        introMotion.handwritingStart,
      );
      timeline.to(stroke, {
        x: endX,
        duration: introMotion.handwriting,
        ease: 'power1.inOut',
        onUpdate: () => {
          const p = Math.min(1, Math.max(0, (stroke.x - startX) / (endX - startX)));
          maskRef.current?.setAttribute('width', String(stroke.x));
          move(
            stroke.x,
            54 + Math.sin(p * Math.PI * 18) * 2.2,
            40 + Math.sin(p * Math.PI * 14) * 2.5,
          );
        },
      });
      timeline.to(
        penRef.current,
        { opacity: 0, duration: introMotion.penLift, ease: 'power2.out' },
        '>',
      );
      timeline.to(
        lift,
        {
          p: 1,
          duration: introMotion.penLift,
          ease: 'none',
          onUpdate: () => move(endX + lift.p * 20, 54 - lift.p * 36, 40 + lift.p * 14),
        },
        '<',
      );
      timeline.call(() => dismiss(), [], `+=${introMotion.pause}`);
    });
    return () => {
      cancelled = true;
      timeline?.kill();
      exit?.kill();
      entrance?.revert();
      window.clearTimeout(failsafe);
      window.removeEventListener('keydown', key);
      reduced.removeEventListener('change', motion);
    };
  }, []);
  if (!visible) return null;
  return (
    <div
      ref={root}
      data-testid="splash"
      className="fixed inset-0 z-50 hidden h-dvh w-full cursor-pointer flex-col items-center justify-center bg-canvas p-6 text-ink"
      onClick={() => skip.current()}
    >
      <div
        className="flex min-h-56 flex-col items-center justify-center text-center"
        aria-hidden="true"
      >
        <div className="relative mb-0 inline-block text-center text-5xl font-semibold leading-tight tracking-tight sm:text-6xl md:text-7xl">
          <span ref={nameRef} />
          <span className="absolute top-0 left-full ml-1 animate-cursor-blink font-light motion-reduce:animate-none">
            |
          </span>
        </div>
        <svg
          viewBox="0 0 520 80"
          className="handwriting-svg-wrap w-full max-w-lg h-auto overflow-visible mx-auto mt-2 block"
        >
          <defs>
            <mask id="inkMask">
              <rect ref={maskRef} x="0" y="0" width="0" height="80" className="fill-white" />
            </mask>

            <filter id="penShadow" x="-25%" y="-25%" width="160%" height="160%">
              <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="black" floodOpacity="0.25" />
            </filter>
          </defs>

          <text
            ref={textRef}
            x="260"
            y="54"
            textAnchor="middle"
            className="font-cursive fill-ink"
            fontSize="58"
            fontWeight="400"
            letterSpacing="0.5"

            mask="url(#inkMask)"
          >
            Creative Writer
          </text>

          <g ref={penRef} opacity="0" filter="url(#penShadow)">
            <path
              d="M 0 0 C -1.5 -3 -3.8 -7 -3.8 -10 L -2.8 -13 L 2.8 -13 L 3.8 -10 C 3.8 -7 1.5 -3 0 0 Z"
              className="fill-pen-gold stroke-pen-outline stroke-1"
            />
            <path
              d="M 0 0 L -1.2 -8 L -2.8 -13 L 0 -13 Z"
              className="fill-pen-highlight opacity-60"
            />

            <line x1="0" y1="0" x2="0" y2="-9" className="stroke-ink stroke-1" />

            <circle cx="0" cy="-9" r="0.9" className="fill-ink" />

            <path d="M -2.8 -13 L -2.5 -20 L 2.5 -20 L 2.8 -13 Z" className="fill-action-hover" />

            <path d="M -3.2 -20 L -3.2 -22.5 L 3.2 -22.5 L 3.2 -20 Z" className="fill-pen-gold" />

            <path
              d="M -3 -22.5 L -2.6 -56 C -2.6 -60 2.6 -60 2.6 -56 L 3 -22.5 Z"
              className="fill-ink"
            />

            <line
              x1="-0.8"
              y1="-23"
              x2="-0.6"
              y2="-55"
              className="stroke-muted stroke-1 opacity-60"
              strokeLinecap="round"
            />

            <path
              d="M 1 -24 L 1 -48 C 1 -50 2.2 -50 2.2 -48 L 2.2 -24 Z"
              className="fill-pen-gold opacity-85"
            />
          </g>
        </svg>
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          skip.current();
        }}
        className="absolute bottom-8 text-xs uppercase tracking-widest text-secondary opacity-70 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        Click anywhere to enter
        <span className="sr-only">. Skip introduction, or press Escape.</span>
      </button>
    </div>
  );
}
