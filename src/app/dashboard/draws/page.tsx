"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  CalendarDays,
  AlertTriangle,
  Clock,
  Gift,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/loading";
import {
  cn,
  formatCurrency,
  getMonthName,
  calculateMatches,
} from "@/lib/utils";
import type { Draw, DrawEntry, GolfScore } from "@/types";

/* ------------------------------------------------------------------ */
/*  Animations                                                         */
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
/*  Number ball component                                              */
/* ------------------------------------------------------------------ */

function NumberBall({
  value,
  matched = false,
  size = "md",
}: {
  value: number;
  matched?: boolean;
  size?: "sm" | "md";
}) {
  const sizeClass = size === "sm" ? "h-9 w-9 text-xs" : "h-11 w-11 text-sm";
  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold tabular-nums",
        "transition-all duration-300 border-2",
        sizeClass,
        matched
          ? "bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-500/25"
          : "bg-white text-gray-700 border-gray-200"
      )}
    >
      {value}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

function DrawsSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4">
        <Skeleton className="h-6 w-40" />
        <div className="flex gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-11" circle />
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/60 bg-white p-5 space-y-3"
          >
            <Skeleton className="h-5 w-48" />
            <div className="flex gap-2">
              {Array.from({ length: 5 }).map((_, j) => (
                <Skeleton key={j} className="h-9 w-9" circle />
              ))}
            </div>
            <Skeleton className="h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function DrawsPage() {
  const [scores, setScores] = useState<GolfScore[]>([]);
  const [draws, setDraws] = useState<Draw[]>([]);
  const [entries, setEntries] = useState<DrawEntry[]>([]);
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

      const [scoresRes, drawsRes, entriesRes] = await Promise.all([
        supabase
          .from("golf_scores")
          .select("*")
          .eq("user_id", user.id)
          .order("played_at", { ascending: false })
          .limit(5),
        supabase
          .from("draws")
          .select("*")
          .eq("status", "published")
          .order("year", { ascending: false })
          .order("month", { ascending: false })
          .limit(12),
        supabase
          .from("draw_entries")
          .select("*")
          .eq("user_id", user.id),
      ]);

      if (scoresRes.data) setScores(scoresRes.data as GolfScore[]);
      if (drawsRes.data) setDraws(drawsRes.data as Draw[]);
      if (entriesRes.data) setEntries(entriesRes.data as DrawEntry[]);

      setLoading(false);
    }

    fetchData();
  }, []);

  if (loading) return <DrawsSkeleton />;

  const userNumbers = scores.map((s) => s.score).sort((a, b) => a - b);
  const hasEnoughScores = userNumbers.length >= 5;

  // Upcoming draw info
  const now = new Date();
  const nextMonth = now.getMonth() + 2; // 1-indexed
  const nextYear = nextMonth > 12 ? now.getFullYear() + 1 : now.getFullYear();
  const nextMonthNum = nextMonth > 12 ? 1 : nextMonth;
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (endOfMonth.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )
  );

  // Helper to find entry for a draw
  const getEntryForDraw = (drawId: string) =>
    entries.find((e) => e.draw_id === drawId);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Header */}
      <motion.div variants={cardVariants}>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          Prize Draws
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Your golf scores are your lottery numbers. Match numbers to win.
        </p>
      </motion.div>

      {/* Score warning */}
      {!hasEnoughScores && (
        <motion.div variants={cardVariants}>
          <div className="flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200/70 px-5 py-4">
            <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-800">
                You need {5 - userNumbers.length} more score{5 - userNumbers.length > 1 ? "s" : ""}
              </p>
              <p className="text-xs text-amber-600 mt-0.5">
                Enter 5 golf scores to participate in the monthly prize draw. Your
                scores become your draw numbers.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Upcoming draw */}
      <motion.div variants={cardVariants}>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-800 to-emerald-600 px-6 py-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                  <CalendarDays className="h-5 w-5 text-white" />
                </div>
                <div>
                  <p className="text-sm text-emerald-100 font-medium">Upcoming Draw</p>
                  <p className="text-xl font-bold text-white">
                    {getMonthName(nextMonthNum)} {nextYear}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1.5 text-emerald-200">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">{daysLeft} days remaining</span>
                </div>
              </div>
            </div>
          </div>
          <CardBody className="space-y-5">
            {/* Estimated prize pool */}
            <div className="flex items-center gap-3 rounded-xl bg-amber-50/60 border border-amber-100 px-4 py-3">
              <Gift className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-xs text-amber-600 font-medium">Estimated Prize Pool</p>
                <p className="text-lg font-bold text-amber-800 tabular-nums">
                  {formatCurrency(2500)}
                </p>
              </div>
            </div>

            {/* Your numbers */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                Your Numbers
              </p>
              {userNumbers.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {userNumbers.map((num, i) => (
                    <motion.div
                      key={`${num}-${i}`}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: i * 0.08, type: "spring", stiffness: 300 }}
                    >
                      <NumberBall value={num} />
                    </motion.div>
                  ))}
                  {/* Placeholder balls for missing scores */}
                  {Array.from({ length: Math.max(0, 5 - userNumbers.length) }).map(
                    (_, i) => (
                      <div
                        key={`empty-${i}`}
                        className="h-11 w-11 rounded-full border-2 border-dashed border-gray-200 flex items-center justify-center"
                      >
                        <span className="text-xs text-gray-300">?</span>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400">
                  Enter your scores to see your draw numbers here.
                </p>
              )}
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* Past draws */}
      <motion.div variants={cardVariants} className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Past Draws
          </h2>
          <Trophy className="h-4 w-4 text-gray-300" />
        </div>

        {draws.length === 0 ? (
          <Card>
            <CardBody className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                <Trophy className="h-7 w-7 text-gray-300" />
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">
                No draws yet
              </h3>
              <p className="text-sm text-gray-500 max-w-sm">
                Published draw results will appear here. Stay tuned for the next
                monthly draw.
              </p>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-3">
            {draws.map((draw, i) => {
              const entry = getEntryForDraw(draw.id);
              const matchCount = entry
                ? entry.match_count
                : userNumbers.length >= 5
                ? calculateMatches(userNumbers, draw.winning_numbers)
                : 0;
              const prizeWon = entry?.prize_amount ?? 0;

              return (
                <motion.div
                  key={draw.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                >
                  <Card hoverable>
                    <CardBody className="space-y-4">
                      {/* Draw header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-xl bg-gray-100 flex items-center justify-center">
                            <CalendarDays className="h-5 w-5 text-gray-500" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">
                              {getMonthName(draw.month)} {draw.year}
                            </p>
                            <p className="text-xs text-gray-400">
                              Pool: {formatCurrency(draw.prize_pool_total)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {prizeWon > 0 && (
                            <Badge variant="success">
                              Won {formatCurrency(prizeWon)}
                            </Badge>
                          )}
                          {matchCount > 0 && (
                            <Badge
                              variant={
                                matchCount >= 4
                                  ? "success"
                                  : matchCount >= 3
                                  ? "warning"
                                  : "info"
                              }
                            >
                              {matchCount} match{matchCount !== 1 ? "es" : ""}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Winning numbers */}
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 mb-2">
                          Winning Numbers
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {draw.winning_numbers.map((num, j) => (
                            <NumberBall
                              key={`${draw.id}-${j}`}
                              value={num}
                              size="sm"
                              matched={userNumbers.includes(num)}
                            />
                          ))}
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
