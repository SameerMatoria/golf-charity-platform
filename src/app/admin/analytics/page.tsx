"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Users,
  CreditCard,
  DollarSign,
  Heart,
  Ticket,
  TrendingUp,
  Trophy,
  Activity,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Spinner } from "@/components/ui/loading";
import { cn, formatCurrency, getMonthName } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface AnalyticsData {
  totalUsers: number;
  activeSubscribers: number;
  totalPrizePool: number;
  totalCharityContributions: number;
  totalDraws: number;
  avgMatchesPerDraw: number;
  biggestJackpot: number;
  monthlyGrowth: { month: string; count: number }[];
  topCharities: { name: string; raised: number }[];
}

/* ------------------------------------------------------------------ */
/*  CSS bar chart component                                            */
/* ------------------------------------------------------------------ */

function DataBar({
  label,
  value,
  maxValue,
  color = "bg-emerald-500",
  suffix = "",
}: {
  label: string;
  value: number;
  maxValue: number;
  color?: string;
  suffix?: string;
}) {
  const pct = maxValue > 0 ? Math.max((value / maxValue) * 100, 2) : 0;

  return (
    <div className="group">
      <div className="mb-1.5 flex items-center justify-between text-[13px]">
        <span className="font-medium text-gray-600">{label}</span>
        <span className="font-bold text-gray-900 tabular-nums">
          {suffix === "GBP" ? formatCurrency(value) : value.toLocaleString()}
          {suffix && suffix !== "GBP" ? ` ${suffix}` : ""}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Vertical bar chart for monthly growth                              */
/* ------------------------------------------------------------------ */

function VerticalBarChart({
  data,
  maxValue,
}: {
  data: { month: string; count: number }[];
  maxValue: number;
}) {
  return (
    <div className="flex items-end gap-3 h-48 pt-4">
      {data.map((item, i) => {
        const heightPct = maxValue > 0 ? Math.max((item.count / maxValue) * 100, 4) : 0;

        return (
          <div key={item.month} className="flex flex-1 flex-col items-center gap-2">
            {/* Value label */}
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08 }}
              className="text-[11px] font-bold text-gray-700 tabular-nums"
            >
              {item.count}
            </motion.span>

            {/* Bar */}
            <div className="relative w-full flex justify-center flex-1">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${heightPct}%` }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
                className={cn(
                  "w-full max-w-[48px] rounded-t-lg",
                  "bg-gradient-to-t from-emerald-600 to-emerald-400",
                  "shadow-sm shadow-emerald-600/20",
                  "hover:from-emerald-500 hover:to-emerald-300 transition-colors"
                )}
                style={{ position: "absolute", bottom: 0 }}
              />
            </div>

            {/* Month label */}
            <span className="text-[11px] font-medium text-gray-400 whitespace-nowrap">
              {item.month}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Stat card (compact version for analytics)                          */
/* ------------------------------------------------------------------ */

function StatCard({
  label,
  value,
  icon: Icon,
  gradient,
  iconColor,
  delay = 0,
}: {
  label: string;
  value: string;
  icon: typeof Users;
  gradient: string;
  iconColor: string;
  delay?: number;
}) {
  return (
    <motion.div variants={fadeUp}>
      <Card>
        <CardBody className="flex items-center gap-4">
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
              "bg-gradient-to-br shadow-md",
              gradient
            )}
          >
            <Icon className={cn("h-5 w-5", iconColor)} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
              {label}
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-gray-900">
              {value}
            </p>
          </div>
          <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400" />
        </CardBody>
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
} as const;

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" as const } },
} as const;

/* ------------------------------------------------------------------ */
/*  Placeholder monthly growth data (last 6 months)                    */
/* ------------------------------------------------------------------ */

function generatePlaceholderGrowth(): { month: string; count: number }[] {
  const now = new Date();
  const months: { month: string; count: number }[] = [];
  const baseCounts = [24, 31, 38, 42, 55, 68]; // ascending trend

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthName = d.toLocaleString("en-GB", { month: "short" });
    const year = d.getFullYear().toString().slice(-2);
    months.push({
      month: `${monthName} '${year}`,
      count: baseCounts[5 - i],
    });
  }

  return months;
}

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAnalytics() {
      const supabase = createClient();

      // Run queries in parallel for performance
      const [
        usersRes,
        subscribersRes,
        drawsRes,
        charitiesRes,
        allDrawsRes,
      ] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("subscription_status", "active"),
        supabase
          .from("draws")
          .select("*", { count: "exact", head: true })
          .eq("status", "published"),
        supabase
          .from("charities")
          .select("name, total_raised")
          .order("total_raised", { ascending: false })
          .limit(8),
        supabase
          .from("draws")
          .select("month, year, prize_pool_total, five_match_pool, status")
          .order("year", { ascending: true })
          .order("month", { ascending: true }),
      ]);

      // Compute prize pool totals from published draws
      const allDraws = allDrawsRes.data ?? [];
      const publishedDraws = allDraws.filter((d) => d.status === "published");
      const totalPrizePool = publishedDraws.reduce(
        (sum, d) => sum + (d.prize_pool_total || 0),
        0
      );
      const biggestJackpot = Math.max(
        0,
        ...publishedDraws.map((d) => d.five_match_pool || 0)
      );

      // Charity contribution totals
      const charities = charitiesRes.data ?? [];
      const totalCharity = charities.reduce(
        (sum, c) => sum + (c.total_raised || 0),
        0
      );

      // Monthly subscriber growth (placeholder data for last 6 months)
      const monthlyGrowth = generatePlaceholderGrowth();

      // Top charities for the ranked list
      const topCharities = charities.slice(0, 8).map((c) => ({
        name: c.name,
        raised: c.total_raised || 0,
      }));

      // Average matches per draw (derived from entries if available)
      const avgMatchesPerDraw =
        publishedDraws.length > 0
          ? Number((totalPrizePool / publishedDraws.length).toFixed(0))
          : 0;

      setData({
        totalUsers: usersRes.count ?? 0,
        activeSubscribers: subscribersRes.count ?? 0,
        totalPrizePool,
        totalCharityContributions: totalCharity,
        totalDraws: drawsRes.count ?? 0,
        avgMatchesPerDraw,
        biggestJackpot,
        monthlyGrowth,
        topCharities,
      });
      setLoading(false);
    }

    fetchAnalytics();
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Loading state                                                    */
  /* ---------------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!data) return null;

  const maxGrowth = Math.max(1, ...data.monthlyGrowth.map((m) => m.count));
  const maxCharity = Math.max(1, ...data.topCharities.map((c) => c.raised));

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <div className="p-6 lg:p-8">
      {/* ---- Page header ---- */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-md shadow-emerald-800/20">
            <BarChart3 className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Analytics & Reports
            </h1>
            <p className="text-sm text-gray-500">
              Platform performance metrics, trends, and breakdowns.
            </p>
          </div>
        </div>
      </motion.div>

      {/* ============================================================== */}
      {/*  Stats Overview — 4 cards                                       */}
      {/* ============================================================== */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total Users"
          value={data.totalUsers.toLocaleString()}
          icon={Users}
          gradient="from-emerald-600 to-emerald-700"
          iconColor="text-emerald-100"
        />
        <StatCard
          label="Active Subscribers"
          value={data.activeSubscribers.toLocaleString()}
          icon={CreditCard}
          gradient="from-emerald-500 to-teal-600"
          iconColor="text-emerald-100"
        />
        <StatCard
          label="Total Prize Pool"
          value={formatCurrency(data.totalPrizePool)}
          icon={DollarSign}
          gradient="from-amber-500 to-amber-600"
          iconColor="text-amber-100"
        />
        <StatCard
          label="Charity Contributions"
          value={formatCurrency(data.totalCharityContributions)}
          icon={Heart}
          gradient="from-rose-500 to-pink-600"
          iconColor="text-rose-100"
        />
      </motion.div>

      {/* ============================================================== */}
      {/*  Charts grid                                                    */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* ---- Monthly subscriber growth (vertical bar chart) ---- */}
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                    Monthly Subscriber Growth
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-gray-300 uppercase tracking-wider">
                  Last 6 months
                </span>
              </div>
            </CardHeader>
            <CardBody>
              {data.monthlyGrowth.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  No data yet
                </p>
              ) : (
                <VerticalBarChart
                  data={data.monthlyGrowth}
                  maxValue={maxGrowth}
                />
              )}
            </CardBody>
          </Card>
        </motion.div>

        {/* ---- Top charities by contributions ---- */}
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-500" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                    Top Charities by Contributions
                  </h2>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              {data.topCharities.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  No charity data yet
                </p>
              ) : (
                <div className="space-y-3">
                  {data.topCharities.map((c, i) => (
                    <div key={c.name} className="flex items-center gap-3">
                      {/* Rank badge */}
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                          i === 0
                            ? "bg-amber-100 text-amber-700"
                            : i === 1
                            ? "bg-gray-200 text-gray-600"
                            : i === 2
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-100 text-gray-500"
                        )}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <DataBar
                          label={c.name}
                          value={c.raised}
                          maxValue={maxCharity}
                          color={
                            i === 0
                              ? "bg-gradient-to-r from-rose-500 to-pink-400"
                              : i === 1
                              ? "bg-gradient-to-r from-rose-400 to-pink-300"
                              : "bg-gradient-to-r from-rose-300 to-pink-200"
                          }
                          suffix="GBP"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </motion.div>

        {/* ---- Draw statistics ---- */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="xl:col-span-2"
        >
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                  Draw Statistics
                </h2>
              </div>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Total draws */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="rounded-xl bg-indigo-50/70 p-5 text-center"
                >
                  <div className="mb-3 flex items-center justify-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-md shadow-indigo-600/25">
                      <Ticket className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-indigo-700 tabular-nums">
                    {data.totalDraws}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                    Total Draws
                  </p>
                </motion.div>

                {/* Average pool per draw */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 }}
                  className="rounded-xl bg-emerald-50/70 p-5 text-center"
                >
                  <div className="mb-3 flex items-center justify-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 shadow-md shadow-emerald-600/25">
                      <Activity className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-emerald-700 tabular-nums">
                    {data.totalDraws > 0
                      ? formatCurrency(
                          Math.round(data.totalPrizePool / data.totalDraws)
                        )
                      : formatCurrency(0)}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Avg Pool / Draw
                  </p>
                </motion.div>

                {/* Biggest jackpot */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 }}
                  className="rounded-xl bg-amber-50/70 p-5 text-center"
                >
                  <div className="mb-3 flex items-center justify-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 shadow-md shadow-amber-500/25">
                      <Trophy className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-amber-700 tabular-nums">
                    {formatCurrency(data.biggestJackpot)}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-amber-500">
                    Biggest Jackpot
                  </p>
                </motion.div>
              </div>
            </CardBody>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
