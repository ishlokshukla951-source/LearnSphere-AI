import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

export const MOTION_TOKENS = {
  ease: [0.22, 1, 0.36, 1] as const,
  spring: { stiffness: 320, damping: 30, mass: 0.9 },
  softSpring: { stiffness: 180, damping: 26, mass: 1 },
  duration: {
    fast: 0.22,
    base: 0.45,
    slow: 0.72,
  },
  stagger: 0.06,
};

/**
 * Returns true only on desktop/pointer devices so touch devices skip cursor tracking.
 */
export function useIsFinePointer(): boolean {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return fine;
}

/**
 * Refined hairline scroll progress bar across top of page.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 34, restDelta: 0.001 });
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] origin-left z-50 bg-gradient-to-r from-[#6257E8] via-[#9278FF] to-[#22BED1] pointer-events-none"
    />
  );
}

/**
 * Soft cursor-following spotlight atmosphere for hero & showcase sections.
 * Smooth spring interpolation, zero pointer obstruction, auto-disabled on touch devices.
 */
export function SpotlightContainer({
  children,
  className = '',
  intensity = 0.14,
  darkModeTint = false,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
  darkModeTint?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useIsFinePointer();
  const reduced = useReducedMotion();
  const active = finePointer && !reduced;

  const rawX = useMotionValue(420);
  const rawY = useMotionValue(220);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24, mass: 0.6 });
  const [hovered, setHovered] = useState(false);

  const bgPrimary = useMotionTemplate`radial-gradient(620px circle at ${smoothX}px ${smoothY}px, rgba(98, 87, 232, ${
    hovered || darkModeTint ? intensity : intensity * 0.65
  }), rgba(146, 120, 255, ${intensity * 0.45}) 35%, rgba(34, 190, 209, ${intensity * 0.2}) 60%, transparent 78%)`;

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!active || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    rawX.set(e.clientX - rect.left);
    rawY.set(e.clientY - rect.top);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`relative overflow-x-clip ${className}`}
    >
      {active && (
        <motion.div
          aria-hidden="true"
          style={{ background: bgPrimary }}
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500"
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Interactive card with radial hover spotlight, illuminated border highlight,
 * and optional restrained 3D perspective tilt on fine-pointer desktop screens.
 */
interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tilt?: boolean;
  spotlightColor?: string;
  contentClassName?: string;
}

export function SpotlightCard({
  children,
  className = '',
  contentClassName = '',
  tilt = false,
  spotlightColor = 'rgba(98, 87, 232, 0.13)',
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useIsFinePointer();
  const reduced = useReducedMotion();
  const enableFx = finePointer && !reduced;

  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);
  const rx = useSpring(0, { stiffness: 220, damping: 26 });
  const ry = useSpring(0, { stiffness: 220, damping: 26 });
  const [hover, setHover] = useState(false);

  const glow = useMotionTemplate`radial-gradient(320px circle at ${mx}px ${my}px, ${spotlightColor}, rgba(34, 190, 209, 0.05) 45%, transparent 72%)`;
  const borderGlow = useMotionTemplate`radial-gradient(240px circle at ${mx}px ${my}px, rgba(146, 120, 255, 0.45), transparent 65%)`;

  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!enableFx || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mx.set(x);
    my.set(y);
    if (tilt) {
      const px = x / rect.width - 0.5;
      const py = y / rect.height - 0.5;
      rx.set(py * -4.5);
      ry.set(px * 4.5);
    }
  };

  const onLeave = () => {
    setHover(false);
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={onLeave}
      style={
        tilt && enableFx
          ? { rotateX: rx, rotateY: ry, transformPerspective: 1000 }
          : undefined
      }
      className={`group relative rounded-2xl border border-[#E8E9F1] dark:border-[#262D42] bg-white dark:bg-[#131826] transition-[border-color,box-shadow] duration-300 ${
        hover ? 'border-[#6257E8]/35 dark:border-[#9278FF]/40 shadow-[0_14px_38px_-22px_rgba(98,87,232,0.28)]' : ''
      } ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {enableFx && (
        <>
          <motion.div
            aria-hidden="true"
            style={{ background: glow }}
            className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ${
              hover ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <motion.div
            aria-hidden="true"
            style={{
              background: borderGlow,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
              padding: '1px',
            }}
            className={`pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ${
              hover ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}
      <div className={`relative z-10 h-full ${contentClassName}`}>{children}</div>
    </motion.div>
  );
}

/**
 * Character/letter-grid reveal reserved for major storytelling headlines.
 * Preserves screen-reader text via sr-only, prevents layout shift, and settles sharply.
 */
export function LetterGridReveal({
  text,
  highlightWords = [],
  className = '',
  as = 'h2',
  immediate = false,
  delay = 0,
}: {
  text: string;
  highlightWords?: string[];
  className?: string;
  as?: 'h1' | 'h2' | 'h3';
  immediate?: boolean;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const reduced = useReducedMotion();
  const shouldPlay = immediate || inView;

  const cleanHighlight = highlightWords.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const words = text.split(' ');
  const Tag = as;

  if (reduced) {
    return (
      <Tag className={className}>
        {words.map((word, wi) => {
          const isHl = cleanHighlight.includes(word.toLowerCase().replace(/[^a-z0-9]/g, ''));
          return (
            <span key={`${word}-${wi}`} className={isHl ? 'text-gradient-brand' : undefined}>
              {word}
              {wi < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </Tag>
    );
  }

  let charCounter = 0;

  return (
    <div ref={ref}>
      <Tag className={className}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true" className="inline">
          {words.map((word, wi) => {
            const isHl = cleanHighlight.includes(word.toLowerCase().replace(/[^a-z0-9]/g, ''));
            return (
              <span key={`${word}-${wi}`} className="inline-block whitespace-nowrap">
                {Array.from(word).map((ch, ci) => {
                  const idx = charCounter++;
                  const staggerDelay = delay + Math.min(idx * 0.018, 0.58);
                  return (
                    <motion.span
                      key={`${wi}-${ci}`}
                      initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                      animate={
                        shouldPlay
                          ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                          : { opacity: 0, y: 14, filter: 'blur(6px)' }
                      }
                      transition={{
                        duration: 0.44,
                        delay: staggerDelay,
                        ease: MOTION_TOKENS.ease,
                      }}
                      className={`inline-block will-change-transform ${
                        isHl ? 'text-gradient-brand' : ''
                      }`}
                    >
                      {ch}
                    </motion.span>
                  );
                })}
                {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
              </span>
            );
          })}
        </span>
      </Tag>
    </div>
  );
}

/**
 * Word-level mask reveal for section headings & introductions.
 */
export function TextReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
        whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.52, delay, ease: MOTION_TOKENS.ease }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Shared scroll-triggered reveal wrapper.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  y = 18,
  scale = 1,
  clipReveal = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  scale?: number;
  clipReveal?: boolean;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={
        clipReveal
          ? { opacity: 0, clipPath: 'inset(6% 0% 6% 0% round 16px)', scale: 0.98 }
          : { opacity: 0, y, scale }
      }
      whileInView={
        clipReveal
          ? { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)', scale: 1 }
          : { opacity: 1, y: 0, scale: 1 }
      }
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.62, delay, ease: MOTION_TOKENS.ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle layered scroll parallax (disabled automatically under reduced motion / mobile).
 */
export function ParallaxElement({
  children,
  className = '',
  offset = 24,
}: {
  children: ReactNode;
  className?: string;
  offset?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const finePointer = useIsFinePointer();
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  if (!finePointer || reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Desktop magnetic button preserving real clicks, keyboard focus, and disabled state.
 */
interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  strength?: number;
}

export function MagneticButton({
  children,
  className = '',
  strength = 0.22,
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const finePointer = useIsFinePointer();
  const reduced = useReducedMotion();
  const enabled = finePointer && !reduced && !disabled;

  const x = useSpring(0, { stiffness: 320, damping: 24 });
  const y = useSpring(0, { stiffness: 320, damping: 24 });

  const onMove = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(Math.max(-8, Math.min(8, dx * strength)));
    y.set(Math.max(-6, Math.min(6, dy * strength)));
  };

  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      disabled={disabled}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={enabled ? { x, y } : undefined}
      whileTap={reduced || disabled ? undefined : { scale: 0.975 }}
      className={`transition-[background-color,border-color,box-shadow] duration-200 ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

/**
 * Animated counter strictly displaying real numeric values passed by parent.
 */
export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  duration = 0.9,
  className = '',
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 'some' });
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, inView, reduced, duration]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Subtle illuminated perimeter wrapper for showcase previews.
 */
export function GlowBorder({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative rounded-[18px] p-[1px] bg-gradient-to-br from-[#6257E8]/35 via-[#9278FF]/20 to-[#22BED1]/35 shadow-[0_18px_52px_-28px_rgba(98,87,232,0.34)] ${className}`}
    >
      <div className="rounded-[17px] bg-white dark:bg-[#131826] h-full w-full overflow-hidden">
        {children}
      </div>
    </div>
  );
}

/**
 * Tasteful route / workspace section transition.
 */
export function PageTransition({
  children,
  transitionKey,
  className = '',
}: {
  children: ReactNode;
  transitionKey: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={transitionKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.24, ease: MOTION_TOKENS.ease }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/**
 * Smooth height & opacity accordion item for FAQ & expandable disclosures.
 */
export function AnimatedAccordionItem({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: MOTION_TOKENS.ease }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
