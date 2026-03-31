"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { Trophy, Clock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const tiers = [
  {
    label: "5-Match Jackpot",
    percentage: "40%",
    amount: 5000,
    icon: Sparkles,
    accent: "from-amber-500 to-amber-400",
    ring: "ring-amber-400/30",
    bgGlow: "bg-amber-500/10",
    textColor: "text-amber-600",
  },
  {
    label: "4-Match Prize",
    percentage: "35%",
    amount: 4375,
    icon: Trophy,
    accent: "from-emerald-600 to-emerald-500",
    ring: "ring-emerald-400/30",
    bgGlow: "bg-emerald-500/10",
    textColor: "text-emerald-600",
  },
  {
    label: "3-Match Prize",
    percentage: "25%",
    amount: 3125,
    icon: Trophy,
    accent: "from-sky-500 to-sky-400",
    ring: "ring-sky-400/30",
    bgGlow: "bg-sky-500/10",
    textColor: "text-sky-600",
  },
];

function AnimatedCounter({
  target,
  prefix = "",
  duration = 2000,
}: {
  target: number;
  prefix?: string;
  duration?: number;
}) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  useEffect(() => {
    if (!inView) return;
    const startTime = performance.now();

    function step(currentTime: number) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * target);
      setCount(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }, [inView, target, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {count.toLocaleString("en-GB")}
    </span>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: 0.3 + i * 0.12,
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
} as const;

export default function PrizeSection() {
  return (
    <section
      id="prizes"
      className="relative overflow-hidden bg-gray-950 py-28 sm:py-36"
    >
      {/* Decorative glows */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute top-[-20%] left-[50%] -translate-x-1/2 h-[700px] w-[700px] rounded-full bg-emerald-900/30 blur-[160px]" />
        <div className="absolute bottom-[-15%] right-[10%] h-[400px] w-[400px] rounded-full bg-amber-900/20 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-8">
        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
            Monthly Prizes
          </span>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            This Month&rsquo;s Prize Pool
          </h2>

          {/* Animated total */}
          <div className="mt-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex flex-col items-center"
            >
              <span className="text-6xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 sm:text-7xl">
                <AnimatedCounter target={12500} prefix={"\u00a3"} />
              </span>
              <span className="mt-2 text-sm font-medium text-gray-400">
                Total prize pool this month
              </span>
            </motion.div>
          </div>

          {/* Next draw callout */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-800/60 bg-emerald-950/50 px-5 py-2"
          >
            <Clock className="h-4 w-4 text-emerald-400" />
            <span className="text-sm font-semibold text-emerald-300">
              Next draw: April 1st, 2026
            </span>
          </motion.div>
        </motion.div>

        {/* Tier cards */}
        <div className="mt-16 grid gap-6 sm:grid-cols-3">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.label}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className={cn(
                "group relative rounded-2xl border border-white/[0.06] bg-white/[0.03] p-8 backdrop-blur-sm",
                "transition-all duration-300 hover:bg-white/[0.06] hover:border-white/[0.1]",
                "ring-1",
                tier.ring
              )}
            >
              {/* Icon glow */}
              <div
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-xl",
                  tier.bgGlow
                )}
              >
                <tier.icon className={cn("h-5 w-5", tier.textColor)} />
              </div>

              {/* Label + percentage */}
              <h3 className="mt-5 text-lg font-bold text-white">
                {tier.label}
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                {tier.percentage} of the prize pool
              </p>

              {/* Amount */}
              <div className="mt-5">
                <span
                  className={cn(
                    "text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r sm:text-4xl",
                    tier.accent
                  )}
                >
                  <AnimatedCounter
                    target={tier.amount}
                    prefix={"\u00a3"}
                    duration={1800}
                  />
                </span>
              </div>

              {/* Subtle bottom shine */}
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-px w-[60%] bg-gradient-to-r",
                  tier.accent,
                  "opacity-20"
                )}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
