"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Users,
  CreditCard,
  DollarSign,
  Heart,
  Ticket,
  ShieldCheck,
  Play,
  PlusCircle,
  Trophy,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/loading";
import { cn, formatCurrency } from "@/lib/utils";
import type { DashboardStats } from "@/types";

/* ------------------------------------------------------------------ */
/*  Stat card configuration                                           */
/* ------------------------------------------------------------------ */

interface StatConfig {
  label: string;
  key: keyof DashboardStats;
  icon: typeof Users;
  gradient: string;
  iconColor: string;
  format?: (v: number) => string;
}

const statCards: StatConfig[] = [
  {
    label: "Total Users",
    key: "total_users",
    icon: Users,
    gradient: "from-emerald-600 to-emerald-700",
    iconColor: "text-emerald-100",
  },
  {
    label: "Active Subscribers",
    key: "active_subscribers",
    icon: CreditCard,
    gradient: "from-emerald-500 to-teal-600",
    iconColor: "text-emerald-100",
  },
  {
    label: "Prize Pool Total",
    key: "total_prize_pool",
    icon: DollarSign,
    gradient: "from-amber-500 to-amber-600",
    iconColor: "text-amber-100",
    format: (v) => formatCurrency(v),
  },
  {
    label: "Charity Contributions",
    key: "total_charity_contributions",
    icon: Heart,
    gradient: "from-rose-500 to-pink-600",
    iconColor: "text-rose-100",
    format: (v) => formatCurrency(v),
  },
  {
    label: "Draws Completed",
    key: "draws_completed",
    icon: Ticket,
    gradient: "from-indigo-500 to-indigo-600",
    iconColor: "text-indigo-100",
  },
  {
    label: "Pending Verifications",
    key: "pending_verifications",
    icon: ShieldCheck,
    gradient: "from-orange-500 to-orange-600",
    iconColor: "text-orange-100",
  },
];

/* ------------------------------------------------------------------ */
/*  Quick actions                                                      */
/* ------------------------------------------------------------------ */

const quickActions = [
  {
    label: "Run Draw",
    href: "/admin/draws",
    icon: Play,
    desc: "Execute the monthly draw",
    color: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    iconBg: "bg-emerald-600",
  },
  {
    label: "Add Charity",
    href: "/admin/charities",
    icon: PlusCircle,
    desc: "Register a new charity",
    color: "bg-amber-50 text-amber-700 hover:bg-amber-100",
    iconBg: "bg-amber-500",
  },
  {
    label: "View Winners",
    href: "/admin/winners",
    icon: Trophy,
    desc: "Review and verify winners",
    color: "bg-indigo-50 text-indigo-700 hover:bg-indigo-100",
    iconBg: "bg-indigo-600",
  },
];

/* ------------------------------------------------------------------ */
/*  Placeholder recent-activity items                                  */
/* ------------------------------------------------------------------ */

const recentActivity = [
  {
    id: 1,
    text: "New subscriber: James Mitchell joined Monthly plan",
    time: "2 minutes ago",
    icon: CreditCard,
    color: "text-emerald-600 bg-emerald-50",
  },
  {
    id: 2,
    text: "Winner verified: Sarah Chen — 4-match winner for March draw",
    time: "15 minutes ago",
    icon: ShieldCheck,
    color: "text-amber-600 bg-amber-50",
  },
  {
    id: 3,
    text: "Draw published: March 2026 results are now live",
    time: "1 hour ago",
    icon: Ticket,
    color: "text-indigo-600 bg-indigo-50",
  },
  {
    id: 4,
    text: "Charity payout: Sent £1,240 to Cancer Research UK",
    time: "3 hours ago",
    icon: Heart,
    color: "text-rose-600 bg-rose-50",
  },
  {
    id: 5,
    text: "New user registration: David Kemp created an account",
    time: "5 hours ago",
    icon: Users,
    color: "text-sky-600 bg-sky-50",
  },
];

/* ------------------------------------------------------------------ */
/*  Container animation variants                                       */
/* ------------------------------------------------------------------ */

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
} as const;

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
} as const;

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      const supabase = createClient();

      const [
        usersRes,
        subscribersRes,
        drawsRes,
        verificationsRes,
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
          .from("winners")
          .select("*", { count: "exact", head: true })
          .eq("verification_status", "pending"),
      ]);

      // Fetch prize pool total from the latest draw
      const { data: drawData } = await supabase
        .from("draws")
        .select("prize_pool_total")
        .order("created_at", { ascending: false })
        .limit(10);

      const totalPrizePool =
        drawData?.reduce((sum, d) => sum + (d.prize_pool_total || 0), 0) ?? 0;

      // Fetch charity contributions (sum of charity total_raised)
      const { data: charityData } = await supabase
        .from("charities")
        .select("total_raised");

      const totalCharity =
        charityData?.reduce((sum, c) => sum + (c.total_raised || 0), 0) ?? 0;

      setStats({
        total_users: usersRes.count ?? 0,
        active_subscribers: subscribersRes.count ?? 0,
        total_prize_pool: totalPrizePool,
        total_charity_contributions: totalCharity,
        draws_completed: drawsRes.count ?? 0,
        pending_verifications: verificationsRes.count ?? 0,
      });
      setLoading(false);
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Admin Dashboard
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of the GolfGives platform performance and recent activity.
        </p>
      </div>

      {/* Stat cards grid */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {statCards.map((cfg) => {
          const value = stats?.[cfg.key] ?? 0;
          const formatted = cfg.format ? cfg.format(value) : value.toLocaleString();

          return (
            <motion.div key={cfg.key} variants={fadeUp}>
              <Card className="overflow-hidden">
                <CardBody className="flex items-center gap-4">
                  <div
                    className={cn(
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                      "bg-gradient-to-br shadow-md",
                      cfg.gradient
                    )}
                  >
                    <cfg.icon className={cn("h-5 w-5", cfg.iconColor)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-gray-400">
                      {cfg.label}
                    </p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-gray-900">
                      {formatted}
                    </p>
                  </div>
                  <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400" />
                </CardBody>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Quick actions + Recent activity */}
      <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Quick actions */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="xl:col-span-1"
        >
          <Card>
            <CardBody>
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-400">
                Quick Actions
              </h2>
              <div className="space-y-3">
                {quickActions.map((action) => (
                  <Link key={action.href} href={action.href}>
                    <div
                      className={cn(
                        "flex items-center gap-4 rounded-xl p-3 transition-colors",
                        action.color
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          action.iconBg
                        )}
                      >
                        <action.icon className="h-5 w-5 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{action.label}</p>
                        <p className="text-[12px] opacity-70">{action.desc}</p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50" />
                    </div>
                  </Link>
                ))}
              </div>
            </CardBody>
          </Card>
        </motion.div>

        {/* Recent activity */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="xl:col-span-2"
        >
          <Card>
            <CardBody>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
                  Recent Activity
                </h2>
                <Activity className="h-4 w-4 text-gray-300" />
              </div>
              <div className="space-y-1">
                {recentActivity.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-gray-50"
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        item.color
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-gray-700">{item.text}</p>
                      <div className="mt-1 flex items-center gap-1.5 text-[12px] text-gray-400">
                        <Clock className="h-3 w-3" />
                        {item.time}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
