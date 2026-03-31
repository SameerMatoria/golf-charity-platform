"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Heart,
  Users,
  Filter,
  X,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/layout/navbar";
import Footer from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Spinner, SkeletonCard } from "@/components/ui/loading";
import { cn, formatCurrency } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Charity } from "@/types";

const CATEGORIES = [
  "All",
  "Health",
  "Education",
  "Environment",
  "Youth",
  "Community",
  "Sports",
  "Animals",
  "Arts",
];

const categoryBadgeVariant: Record<string, "success" | "warning" | "error" | "info" | "neutral"> = {
  Health: "error",
  Education: "info",
  Environment: "success",
  Youth: "warning",
  Community: "neutral",
  Sports: "success",
  Animals: "warning",
  Arts: "info",
};

// Stagger children animation
const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06 },
  },
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
} as const;

export default function CharitiesPage() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const supabase = createClient();

  const fetchCharities = useCallback(async () => {
    setLoading(true);

    let builder = supabase
      .from("charities")
      .select("*")
      .order("featured", { ascending: false })
      .order("supporter_count", { ascending: false });

    if (search.trim()) {
      builder = builder.or(
        `name.ilike.%${search.trim()}%,short_description.ilike.%${search.trim()}%`
      );
    }

    if (activeCategory !== "All") {
      builder = builder.eq("category", activeCategory);
    }

    const { data, error } = await builder;

    if (!error && data) {
      setCharities(data as Charity[]);
    }

    setLoading(false);
  }, [search, activeCategory]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchCharities();
    }, 300);
    return () => clearTimeout(timeout);
  }, [fetchCharities]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />

      {/* ---------------------------------------------------------------- */}
      {/* Hero */}
      {/* ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 pt-[72px]">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-40 right-0 h-[500px] w-[500px] rounded-full bg-emerald-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[400px] rounded-full bg-amber-400/10 blur-[100px]" />

        <div className="relative mx-auto max-w-7xl px-6 pb-16 pt-20 lg:px-8 lg:pb-20 lg:pt-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-emerald-200 backdrop-blur-sm">
              <Heart className="h-4 w-4" />
              Our Charity Partners
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Charities Making
              <span className="block text-amber-400">a Difference</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-emerald-100/80">
              Every subscription supports the causes you care about. Browse our
              partnered charities and choose where your impact goes.
            </p>
          </motion.div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg
            viewBox="0 0 1440 56"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full"
            preserveAspectRatio="none"
          >
            <path
              d="M0 24C240 56 480 56 720 40C960 24 1200 0 1440 24V56H0V24Z"
              className="fill-gray-50"
            />
          </svg>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Search + Filters */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-6 lg:px-8">
        <div className="-mt-6 relative z-10 rounded-2xl border border-gray-200/60 bg-white p-4 shadow-lg shadow-gray-900/[0.04] sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* Search input */}
            <div className="flex-1">
              <Input
                placeholder="Search charities..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                startAdornment={<Search className="h-4 w-4" />}
                endAdornment={
                  search ? (
                    <button
                      onClick={() => setSearch("")}
                      className="pointer-events-auto cursor-pointer text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : undefined
                }
              />
            </div>

            {/* Category pills */}
            <div className="flex flex-wrap gap-2">
              <Filter className="mt-1 h-4 w-4 shrink-0 text-gray-400" />
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200",
                    activeCategory === cat
                      ? "bg-emerald-700 text-white shadow-sm shadow-emerald-900/20"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-800"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Charity Grid */}
      {/* ---------------------------------------------------------------- */}
      <section className="mx-auto w-full max-w-7xl px-6 py-12 lg:px-8 lg:py-16">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} className="h-[360px]" />
            ))}
          </div>
        ) : charities.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <Search className="h-7 w-7 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              No charities found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-gray-500">
              Try adjusting your search or filter to find what you are looking
              for.
            </p>
            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
              className="mt-4 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              Clear all filters
            </button>
          </motion.div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing{" "}
                <span className="font-semibold text-gray-800">
                  {charities.length}
                </span>{" "}
                {charities.length === 1 ? "charity" : "charities"}
              </p>
            </div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              <AnimatePresence mode="popLayout">
                {charities.map((charity) => (
                  <motion.div
                    key={charity.id}
                    variants={itemVariants}
                    layout
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <Link href={`/charities/${charity.slug}`}>
                      <Card hoverable className="group flex h-full flex-col overflow-hidden">
                        {/* Image */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                          {charity.image_url ? (
                            <img
                              src={charity.image_url}
                              alt={charity.name}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100">
                              <Heart className="h-12 w-12 text-emerald-300" />
                            </div>
                          )}

                          {/* Featured badge */}
                          {charity.featured && (
                            <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold text-amber-950 shadow-sm">
                              <Sparkles className="h-3 w-3" />
                              Featured
                            </div>
                          )}

                          {/* Category overlay */}
                          <div className="absolute bottom-3 right-3">
                            <Badge
                              variant={categoryBadgeVariant[charity.category] ?? "neutral"}
                              className="bg-white/90 backdrop-blur-sm"
                            >
                              {charity.category}
                            </Badge>
                          </div>
                        </div>

                        {/* Content */}
                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="text-lg font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                            {charity.name}
                          </h3>
                          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-gray-500 line-clamp-2">
                            {charity.short_description}
                          </p>

                          {/* Stats row */}
                          <div className="mt-4 flex items-center gap-4 border-t border-gray-100 pt-4">
                            <div className="flex items-center gap-1.5 text-sm text-gray-600">
                              <Users className="h-4 w-4 text-emerald-600" />
                              <span className="font-semibold">
                                {charity.supporter_count.toLocaleString()}
                              </span>
                              <span className="text-gray-400">supporters</span>
                            </div>
                            <div className="ml-auto flex items-center gap-1 text-sm font-medium text-emerald-700 opacity-0 transition-opacity group-hover:opacity-100">
                              View
                              <ArrowRight className="h-3.5 w-3.5" />
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </section>

      <Footer />
    </div>
  );
}
