"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const stats = [
  { label: "Members", value: "500+" },
  { label: "Raised for Charity", value: "\u00a345,000+" },
  { label: "Charities Supported", value: "12" },
];

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.2 },
  },
} as const;

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
  },
} as const;

export default function HeroSection() {
  return (
    <section className="relative isolate min-h-screen flex flex-col items-center justify-center overflow-hidden bg-white pt-[72px]">
      {/* ---- Decorative background ---- */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {/* Large soft radial */}
        <div className="absolute top-[-30%] left-[50%] -translate-x-1/2 h-[900px] w-[900px] rounded-full bg-gradient-to-br from-emerald-100/80 via-emerald-50/40 to-transparent blur-3xl" />
        {/* Small gold accent orb */}
        <div className="absolute top-[15%] right-[12%] h-64 w-64 rounded-full bg-amber-200/30 blur-[100px]" />
        {/* Bottom emerald glow */}
        <div className="absolute bottom-[-10%] left-[20%] h-[500px] w-[500px] rounded-full bg-emerald-200/25 blur-[120px]" />
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #065f46 1px, transparent 1px), linear-gradient(to bottom, #065f46 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
      </div>

      {/* ---- Content ---- */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="relative z-10 mx-auto flex max-w-4xl flex-col items-center px-6 text-center"
      >
        {/* Pill badge */}
        <motion.div variants={fadeUp}>
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-4 py-1.5 text-[13px] font-semibold text-emerald-800 backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            Next draw: April 1st
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          variants={fadeUp}
          className="mt-2 text-5xl font-extrabold leading-[1.08] tracking-tight text-gray-950 sm:text-6xl lg:text-7xl"
        >
          Play Golf.{" "}
          <span className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 bg-clip-text text-transparent">
            Win Prizes.
          </span>
          <br />
          Change Lives.
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          variants={fadeUp}
          className="mt-6 max-w-2xl text-lg leading-relaxed text-gray-500 sm:text-xl"
        >
          Subscribe, enter your real golf scores, and compete in monthly prize
          draws &mdash; all while supporting the charities you care about.
          Every round you play makes a difference.
        </motion.p>

        {/* CTAs */}
        <motion.div
          variants={fadeUp}
          className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
        >
          <Link
            href="/auth/signup"
            className={cn(
              "group relative inline-flex items-center gap-2 rounded-xl px-8 py-4 text-[15px] font-semibold text-white",
              "bg-gradient-to-r from-emerald-700 to-emerald-600",
              "shadow-lg shadow-emerald-900/20 transition-all duration-300",
              "hover:shadow-xl hover:shadow-emerald-900/30 hover:brightness-110",
              "active:scale-[0.97]"
            )}
          >
            Get Started
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <Link
            href="#how-it-works"
            className={cn(
              "inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white/70 px-8 py-4 text-[15px] font-semibold text-gray-700 backdrop-blur",
              "transition-all duration-300 hover:border-emerald-300 hover:text-emerald-800 hover:bg-emerald-50/40",
              "active:scale-[0.97]"
            )}
          >
            See How It Works
          </Link>
        </motion.div>

        {/* Stats bar */}
        <motion.div
          variants={fadeUp}
          className="mt-20 flex w-full max-w-xl flex-col items-center gap-6 sm:flex-row sm:justify-between"
        >
          {stats.map((stat, i) => (
            <div key={stat.label} className="flex flex-col items-center">
              <span className="text-3xl font-extrabold tracking-tight text-emerald-800 sm:text-4xl">
                {stat.value}
              </span>
              <span className="mt-1 text-sm font-medium text-gray-400">
                {stat.label}
              </span>
            </div>
          ))}
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2"
      >
        <Link
          href="#how-it-works"
          className="flex flex-col items-center gap-1 text-gray-300 transition-colors hover:text-emerald-600"
        >
          <span className="text-[11px] font-medium uppercase tracking-widest">
            Scroll
          </span>
          <ChevronDown className="h-4 w-4 animate-bounce" />
        </Link>
      </motion.div>
    </section>
  );
}
