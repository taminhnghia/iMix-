import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';

export const PREMIUM_EASE = [0.16, 1, 0.3, 1] as const;

interface ScrollProgressBarProps {
  containerRef: React.RefObject<HTMLElement | null>;
}

export const ScrollProgressBar: React.FC<ScrollProgressBarProps> = ({ containerRef }) => {
  const { scrollYProgress } = useScroll({ container: containerRef });
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600 z-50"
    />
  );
};

interface RevealBlockProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  immediate?: boolean;
}

export const RevealBlock: React.FC<RevealBlockProps> = ({
  children,
  className = '',
  delay = 0,
  y = 16,
  immediate = false,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay, ease: PREMIUM_EASE }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, delay, ease: PREMIUM_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  className = '',
  stagger = 0.055,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({ children, className = '' }) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.44, ease: PREMIUM_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightTint?: 'blue' | 'cyan' | 'violet';
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  className = '',
  spotlightTint = 'blue',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const tintRgba =
    spotlightTint === 'cyan'
      ? 'rgba(6, 182, 212, 0.11)'
      : spotlightTint === 'violet'
      ? 'rgba(124, 58, 237, 0.10)'
      : 'rgba(37, 99, 235, 0.10)';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`group/spot relative transition-transform duration-200 ease-out hover:-translate-y-0.5 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 group-hover/spot:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), ${tintRgba}, transparent 68%)`,
        }}
      />
      {children}
    </div>
  );
};

interface LazyMediaImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  fallback?: React.ReactNode;
  eager?: boolean;
}

export const LazyMediaImage: React.FC<LazyMediaImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  wrapperClassName = 'relative w-full h-full overflow-hidden',
  fallback,
  eager = false,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(eager);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (eager || shouldLoad) return;
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, shouldLoad]);

  return (
    <div ref={wrapperRef} className={wrapperClassName}>
      {!loaded && !failed && (
        <div aria-hidden="true" className="absolute inset-0 imix-shimmer" />
      )}

      {failed ? (
        fallback || <div className="w-full h-full bg-slate-100 dark:bg-slate-900" />
      ) : (
        shouldLoad && (
          <img
            src={src}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
            className={`${className} transition-[opacity,transform,filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              loaded
                ? 'opacity-100 scale-100 blur-0'
                : 'opacity-0 scale-[1.03] blur-[6px]'
            }`}
          />
        )
      )}
    </div>
  );
};

interface PanelSkeletonProps {
  variant?: 'settings' | 'drawer' | 'stage';
}

export const PanelSkeleton: React.FC<PanelSkeletonProps> = ({ variant = 'drawer' }) => {
  if (variant === 'stage') {
    return (
      <div className="w-full rounded-[24px] bg-[#0B1120] border border-slate-800/90 overflow-hidden shadow-[0_24px_60px_-20px_rgba(2,6,23,0.45)]">
        <div className="h-11 px-4 bg-[#0E1629] border-b border-slate-800/90 flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
          </div>
          <div className="h-5 w-28 rounded-md imix-shimmer" />
          <div className="h-5 w-24 rounded-md imix-shimmer" />
        </div>
        <div className="p-6 min-h-[320px] sm:min-h-[340px] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl h-56 imix-shimmer" />
          <div className="rounded-xl h-56 imix-shimmer" />
        </div>
      </div>
    );
  }

  if (variant === 'settings') {
    return (
      <div className="h-full w-full bg-slate-50 dark:bg-slate-950 p-6 sm:p-8 flex flex-col gap-5 max-w-4xl mx-auto">
        <div className="h-7 w-52 rounded-xl imix-shimmer" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 rounded-2xl imix-shimmer" />
          <div className="h-32 rounded-2xl imix-shimmer md:col-span-2" />
        </div>
        <div className="h-44 rounded-2xl imix-shimmer" />
      </div>
    );
  }

  return (
    <div className="w-80 h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-4 space-y-3 shrink-0">
      <div className="h-5 w-32 rounded-lg imix-shimmer" />
      <div className="h-10 w-full rounded-xl imix-shimmer" />
      <div className="h-24 w-full rounded-xl imix-shimmer" />
      <div className="h-24 w-full rounded-xl imix-shimmer" />
    </div>
  );
};
