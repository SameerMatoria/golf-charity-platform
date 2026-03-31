"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CTASection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 py-28 sm:py-36">
      {/* Decorative elements */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {/* Large soft orb */}
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 h-[800px] w-[800px] rounded-full bg-emerald-600/20 blur-[180px]" />
        {/* Gold accent */}
        <div className="absolute top-[20%] right-[15%] h-48 w-48 rounded-full bg-amber-400/10 blur-[80px]" />
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Heading */}
          <h2 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Ready to Play
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-400">
              for a Purpose?
            </span>
          </h2>

          {/* Subtext */}
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-emerald-100/80">
            Make every round of golf count. Join hundreds of golfers who are
            winning prizes and changing lives &mdash; one score at a time.
          </p>

          {/* CTA button */}
          <div className="mt-10">
            <Link
              href="/auth/signup"
              className={cn(
                "group inline-flex items-center gap-3 rounded-xl px-10 py-5 text-[16px] font-bold",
                "bg-white text-emerald-800",
                "shadow-xl shadow-black/10 transition-all duration-300",
                "hover:shadow-2xl hover:shadow-black/15 hover:bg-amber-50 hover:-translate-y-0.5",
                "active:scale-[0.97]"
              )}
            >
              Join GolfGives Today
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Trust points */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {["No commitment required", "Cancel anytime", "Charity from day one"].map(
              (item) => (
                <span
                  key={item}
                  className="flex items-center gap-2 text-[13px] font-medium text-emerald-200/70"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                  {item}
                </span>
              )
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
