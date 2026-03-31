"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Users, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

const charities = [
  {
    name: "Youth on Course",
    description:
      "Making golf accessible to young people everywhere by subsidising rounds to \u00a32 or less, opening doors that change futures.",
    supporters: 187,
    category: "Youth & Sport",
    color: "border-amber-400/60",
    badge: "bg-amber-50 text-amber-700",
  },
  {
    name: "The Golf Trust",
    description:
      "Using the power of golf to improve the lives of people with disabilities, mental health challenges, and social isolation.",
    supporters: 134,
    category: "Health & Wellbeing",
    color: "border-emerald-400/60",
    badge: "bg-emerald-50 text-emerald-700",
  },
  {
    name: "Greenkeepers Benevolent Fund",
    description:
      "Supporting the unsung heroes of golf &mdash; the greenkeepers and their families during times of hardship and need.",
    supporters: 96,
    category: "Community",
    color: "border-sky-400/60",
    badge: "bg-sky-50 text-sky-700",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
} as const;

export default function CharitySpotlight() {
  return (
    <section id="charities" className="relative overflow-hidden bg-white py-28 sm:py-36">
      {/* Subtle decorative glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-[20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-amber-100/30 blur-[140px]"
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
          <span className="text-sm font-semibold uppercase tracking-widest text-amber-600">
            Charity Partners
          </span>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl">
            Making a Real Difference
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-gray-500">
            Every subscription fuels charitable impact. Choose a cause, and
            watch your rounds of golf ripple outward.
          </p>
        </motion.div>

        {/* Charity cards */}
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {charities.map((charity, i) => (
            <motion.div
              key={charity.name}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className={cn(
                "group relative flex flex-col rounded-2xl border-2 bg-white p-8 transition-all duration-300",
                "hover:shadow-xl hover:-translate-y-1",
                charity.color
              )}
            >
              {/* Category badge */}
              <span
                className={cn(
                  "inline-flex self-start rounded-full px-3 py-1 text-[12px] font-semibold",
                  charity.badge
                )}
              >
                {charity.category}
              </span>

              {/* Name */}
              <h3 className="mt-5 text-xl font-bold text-gray-900">
                {charity.name}
              </h3>

              {/* Description */}
              <p
                className="mt-3 flex-1 text-[15px] leading-relaxed text-gray-500"
                dangerouslySetInnerHTML={{ __html: charity.description }}
              />

              {/* Footer */}
              <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-5">
                <div className="flex items-center gap-2 text-gray-400">
                  <Users className="h-4 w-4" />
                  <span className="text-[13px] font-medium">
                    {charity.supporters} supporters
                  </span>
                </div>
                <Link
                  href="/charities"
                  className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-700 transition-colors hover:text-emerald-900"
                >
                  Learn More
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
