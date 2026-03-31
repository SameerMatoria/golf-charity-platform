"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CreditCard,
  Target,
  CalendarClock,
  TrendingUp,
  ArrowRight,
  Trophy,
  Heart,
  Sparkles,
  Clock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/loading";
import { cn, formatCurrency, getMonthName } from "@/lib/utils";
import type { UserProfile, GolfScore } from "@/types";

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
} as const;

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 24, stiffness: 260 },
  },
} as const;

/* ------------------------------------------------------------------ */
/*  Stat cards config                                                  */
/* ------------------------------------------------------------------ */

interface StatConfig {
  label: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  getValue: (profile: UserProfile | null, scores: GolfScore[], totalWinnings: number) => React.ReactNode;
  getSubtext: (profile: UserProfile | null, scores: GolfScore[]) => string;
}

const stats: StatConfig[] = [
  {
    label: "Subscription",
    icon: CreditCard,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-700",
    getValue: (p) => {
      if (!p) return "---";
      const active = p.subscription_status === "active";
      return (
        <Badge variant={active ? "success" : "warning"}>
          {active ? "Active" : p.subscription_status?.replace("_", " ") ?? "Inactive"}
        </Badge>
      );
    },
    getSubtext: (p) =>
      p?.subscription_plan
        ? `${p.subscription_plan.charAt(0).toUpperCase() + p.subscription_plan.slice(1)} plan`
        : "No plan selected",
  },
  {
    label: "Current Scores",
    icon: Target,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    getValue: (_p, s) => (
      <span className="tabular-nums">
        {s.length}
        <span className="text-gray-400 text-lg font-normal"> / 5</span>
      </span>
    ),
    getSubtext: (_p, s) =>
      s.length === 5
        ? "All scores entered"
        : `${5 - s.length} more score${5 - s.length > 1 ? "s" : ""} needed`,
  },
  {
    label: "Next Draw",
    icon: CalendarClock,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-600",
    getValue: () => {
      const now = new Date();
      const nextMonth = now.getMonth() + 2; // 1-indexed next month
      const year = nextMonth > 12 ? now.getFullYear() + 1 : now.getFullYear();
      const month = nextMonth > 12 ? 1 : nextMonth;
      return getMonthName(month);
    },
    getSubtext: () => {
      const now = new Date();
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const daysLeft = Math.max(
        0,
        Math.ceil((endOfMonth.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      );
      return `${daysLeft} day${daysLeft !== 1 ? "s" : ""} until draw`;
    },
  },
  {
    label: "Total Winnings",
    icon: TrendingUp,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-700",
    getValue: (_p, _s, w) => formatCurrency(w),
    getSubtext: (_p, _s) => "Lifetime earnings",
  },
];

/* ------------------------------------------------------------------ */
/*  Recent activity placeholder                                        */
/* ------------------------------------------------------------------ */

const recentActivity = [
  {
    icon: Target,
    color: "text-amber-500 bg-amber-50",
    text: "You entered a new score of 34",
    time: "2 hours ago",
  },
  {
    icon: Trophy,
    color: "text-emerald-500 bg-emerald-50",
    text: "March draw results published",
    time: "1 day ago",
  },
  {
    icon: Heart,
    color: "text-rose-500 bg-rose-50",
    text: "Charity contribution of 15% applied",
    time: "3 days ago",
  },
  {
    icon: CreditCard,
    color: "text-sky-500 bg-sky-50",
    text: "Monthly subscription renewed",
    time: "5 days ago",
  },
];

/* ------------------------------------------------------------------ */
/*  Quick actions                                                      */
/* ------------------------------------------------------------------ */

const quickActions = [
  {
    label: "Enter Score",
    href: "/dashboard/scores",
    icon: Target,
    description: "Add your latest round",
    gradient: "from-emerald-800 to-emerald-600",
    shadow: "shadow-emerald-900/25",
  },
  {
    label: "View Draws",
    href: "/dashboard/draws",
    icon: Trophy,
    description: "Check draw results",
    gradient: "from-amber-600 to-amber-500",
    shadow: "shadow-amber-700/20",
  },
  {
    label: "My Charity",
    href: "/dashboard/charity",
    icon: Heart,
    description: "Manage giving",
    gradient: "from-rose-600 to-rose-500",
    shadow: "shadow-rose-700/20",
  },
];

/* ------------------------------------------------------------------ */
/*  Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/60 bg-white p-5 space-y-3"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/60 bg-white p-5 space-y-3"
          >
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [scores, setScores] = useState<GolfScore[]>([]);
  const [totalWinnings, setTotalWinnings] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const [profileRes, scoresRes, winningsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single(),
        supabase
          .from("golf_scores")
          .select("*")
          .eq("user_id", user.id)
          .order("played_at", { ascending: false })
          .limit(5),
        supabase
          .from("winners")
          .select("prize_amount")
          .eq("user_id", user.id)
          .eq("payment_status", "paid"),
      ]);

      if (profileRes.error) console.error("Profile fetch error:", profileRes.error);
      if (scoresRes.error) console.error("Scores fetch error:", scoresRes.error);
      if (winningsRes.error) console.error("Winnings fetch error:", winningsRes.error);

      if (profileRes.data) setProfile(profileRes.data as UserProfile);
      if (scoresRes.data) setScores(scoresRes.data as GolfScore[]);
      if (winningsRes.data) {
        const total = (winningsRes.data as { prize_amount: number }[]).reduce(
          (acc, e) => acc + e.prize_amount,
          0
        );
        setTotalWinnings(total);
      }

      setLoading(false);
    }

    fetchData();
  }, []);

  if (loading) return <DashboardSkeleton />;

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* ---- Header ---- */}
      <motion.div variants={cardVariants}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Welcome back, {firstName}
            </h1>
            <Sparkles className="h-6 w-6 text-amber-400" />
          </div>
          <p className="text-gray-500 text-sm sm:text-base">
            Here is an overview of your account and recent activity.
          </p>
        </div>
      </motion.div>

      {/* ---- Stat cards ---- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <motion.div key={stat.label} variants={cardVariants}>
            <Card className="h-full">
              <CardBody className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {stat.label}
                  </span>
                  <div
                    className={cn(
                      "h-9 w-9 rounded-xl flex items-center justify-center",
                      stat.iconBg
                    )}
                  >
                    <stat.icon className={cn("h-[18px] w-[18px]", stat.iconColor)} />
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900 tracking-tight">
                  {stat.getValue(profile, scores, totalWinnings)}
                </div>
                <p className="text-xs text-gray-400 font-medium">
                  {stat.getSubtext(profile, scores)}
                </p>
              </CardBody>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ---- Quick actions + Recent activity ---- */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Quick Actions */}
        <motion.div variants={cardVariants} className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 px-1">
            Quick Actions
          </h2>
          <div className="space-y-3">
            {quickActions.map((action) => (
              <Link key={action.href} href={action.href} className="block group">
                <Card hoverable className="overflow-hidden">
                  <CardBody className="flex items-center gap-4 py-4">
                    <div
                      className={cn(
                        "h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0",
                        "bg-gradient-to-br shadow-lg",
                        action.gradient,
                        action.shadow
                      )}
                    >
                      <action.icon className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">
                        {action.label}
                      </p>
                      <p className="text-xs text-gray-400">{action.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-gray-500 group-hover:translate-x-0.5 transition-all" />
                  </CardBody>
                </Card>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={cardVariants} className="lg:col-span-3">
          <Card className="h-full">
            <CardBody className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                  Recent Activity
                </h2>
                <Clock className="h-4 w-4 text-gray-300" />
              </div>
              <div className="space-y-1">
                {recentActivity.map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.08 }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-gray-50/80 transition-colors"
                  >
                    <div
                      className={cn(
                        "h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0",
                        item.color
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 font-medium truncate">
                        {item.text}
                      </p>
                    </div>
                    <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">
                      {item.time}
                    </span>
                  </motion.div>
                ))}
              </div>
            </CardBody>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
