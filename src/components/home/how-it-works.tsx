"use client";

import { motion } from "framer-motion";
import { CreditCard, Trophy, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "01",
    icon: CreditCard,
    title: "Subscribe & Enter Scores",
    description:
      "Pick a plan, then log your real Stableford scores after every round. Your five best scores each month become your draw entry.",
    accent: "from-emerald-600 to-emerald-500",
    bg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  {
    number: "02",
    icon: Trophy,
    title: "Monthly Prize Draw",
    description:
      "On the 1st of every month, five winning numbers are drawn. Match 3, 4, or all 5 to win a share of the prize pool.",
    accent: "from-amber-500 to-amber-400",
    bg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  {
    number: "03",
    icon: Heart,
    title: "Support a Charity",
    description:
      "Choose a charity close to your heart. A portion of every subscription goes directly to the causes our members champion.",
    accent: "from-rose-500 to-rose-400",
    bg: "bg-rose-50",
    iconColor: "text-rose-500",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 48 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.15,
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
} as const;

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative bg-gray-50/70 py-28 sm:py-36 pb-36 sm:pb-44"
    >
      {/* Faint decorative dot grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: "radial-gradient(#065f46 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-8">
        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
            Simple process
          </span>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl">
            How It Works
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-500">
            Three simple steps from the first tee to making a real impact.
          </p>
        </motion.div>

        {/* Cards */}
        <div className="mt-16 grid gap-8 sm:grid-cols-3">
          {steps.map((step, i) => (
            <motion.div
              key={step.number}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="group relative rounded-2xl border border-gray-200/80 bg-white p-8 shadow-sm transition-shadow duration-300 hover:shadow-lg"
            >
              {/* Top gradient line */}
              <div
                className={cn(
                  "absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r",
                  step.accent
                )}
              />

              {/* Step number */}
              <span className="text-[13px] font-bold uppercase tracking-widest text-gray-300">
                Step {step.number}
              </span>

              {/* Icon circle */}
              <div
                className={cn(
                  "mt-5 flex h-14 w-14 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110",
                  step.bg
                )}
              >
                <step.icon className={cn("h-6 w-6", step.iconColor)} />
              </div>

              {/* Title */}
              <h3 className="mt-5 text-xl font-bold text-gray-900">
                {step.title}
              </h3>

              {/* Description */}
              <p className="mt-3 text-[15px] leading-relaxed text-gray-500">
                {step.description}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Connecting line (desktop) */}
        <div
          aria-hidden
          className="mx-auto mt-[-180px] mb-0 hidden h-px w-[60%] bg-gradient-to-r from-transparent via-gray-200 to-transparent sm:block"
          style={{ marginTop: "-11rem", position: "relative", zIndex: -1 }}
        />
      </div>
    </section>
  );
}
