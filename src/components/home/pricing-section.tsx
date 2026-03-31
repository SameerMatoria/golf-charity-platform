"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Star } from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  "Unlimited score entries",
  "Monthly prize draw entry",
  "Choose & support a charity",
  "Winner dashboard access",
  "Real-time leaderboard",
  "Draw result notifications",
];

const plans = [
  {
    name: "Monthly",
    price: "\u00a39.99",
    interval: "/month",
    description: "Flexible month-to-month plan. Cancel anytime.",
    badge: null,
    highlighted: false,
    cta: "Subscribe Now",
  },
  {
    name: "Yearly",
    price: "\u00a389.99",
    interval: "/year",
    description: "Our best value plan. Save 25% compared to monthly.",
    badge: "Best Value",
    highlighted: true,
    cta: "Subscribe Now",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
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

export default function PricingSection() {
  return (
    <section
      id="pricing"
      className="relative overflow-hidden bg-gray-50/70 py-28 sm:py-36"
    >
      {/* Decorative */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: "radial-gradient(#065f46 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-[10%] left-[-5%] h-[500px] w-[500px] rounded-full bg-emerald-200/20 blur-[140px]"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-6 lg:px-8">
        {/* Section heading */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
            Pricing
          </span>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl">
            Simple, Transparent Plans
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-500">
            One subscription. Full access. Every feature included on both plans.
          </p>
        </motion.div>

        {/* Plan cards */}
        <div className="mt-16 grid gap-8 sm:grid-cols-2">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className={cn(
                "relative flex flex-col rounded-2xl border p-8 transition-all duration-300 sm:p-10",
                plan.highlighted
                  ? "border-emerald-300 bg-white shadow-xl shadow-emerald-900/[0.06] ring-1 ring-emerald-200/60"
                  : "border-gray-200/80 bg-white shadow-sm hover:shadow-md"
              )}
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3.5 left-8 sm:left-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-1.5 text-[12px] font-bold text-white shadow-md shadow-amber-500/20">
                    <Star className="h-3 w-3" fill="currentColor" />
                    {plan.badge}
                  </span>
                </div>
              )}

              {/* Plan name */}
              <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
              <p className="mt-1 text-sm text-gray-500">{plan.description}</p>

              {/* Price */}
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-5xl font-extrabold tracking-tight text-gray-950">
                  {plan.price}
                </span>
                <span className="text-lg font-medium text-gray-400">
                  {plan.interval}
                </span>
              </div>

              {/* Savings highlight */}
              {plan.highlighted && (
                <p className="mt-2 text-sm font-semibold text-emerald-600">
                  Save 25% &mdash; that&rsquo;s \u00a330 back in your pocket
                </p>
              )}

              {/* Divider */}
              <div className="my-8 h-px bg-gray-100" />

              {/* Features */}
              <ul className="flex-1 space-y-3.5">
                {features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <div
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                        plan.highlighted
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-gray-100 text-gray-500"
                      )}
                    >
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </div>
                    <span className="text-[15px] text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Link
                href="/auth/signup"
                className={cn(
                  "mt-10 flex items-center justify-center rounded-xl py-4 text-[15px] font-semibold transition-all duration-300",
                  plan.highlighted
                    ? "bg-gradient-to-r from-emerald-700 to-emerald-600 text-white shadow-lg shadow-emerald-900/20 hover:shadow-xl hover:shadow-emerald-900/30 hover:brightness-110 active:scale-[0.97]"
                    : "border border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:text-emerald-800 hover:bg-emerald-50/40 active:scale-[0.97]"
                )}
              >
                {plan.cta}
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Trust note */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-10 text-center text-sm text-gray-400"
        >
          No hidden fees. Cancel anytime. Payments secured by Stripe.
        </motion.p>
      </div>
    </section>
  );
}
