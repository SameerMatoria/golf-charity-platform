"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Target,
  Plus,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Hash,
  Inbox,
  Lock,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/loading";
import { cn, formatDate } from "@/lib/utils";
import type { GolfScore } from "@/types";

/* ------------------------------------------------------------------ */
/*  Animations                                                         */
/* ------------------------------------------------------------------ */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.1 },
  },
} as const;

const itemVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 22, stiffness: 280 },
  },
  exit: {
    opacity: 0,
    x: -40,
    scale: 0.95,
    transition: { duration: 0.2, ease: "easeIn" as const },
  },
} as const;

/* ------------------------------------------------------------------ */
/*  Empty state                                                        */
/* ------------------------------------------------------------------ */

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="h-16 w-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-5">
        <Inbox className="h-8 w-8 text-gray-300" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-1">No scores yet</h3>
      <p className="text-sm text-gray-500 max-w-sm">
        Add your Stableford golf scores below. You can enter up to 5 scores, and
        they will be used as your numbers in the monthly prize draw.
      </p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

function ScoresSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-gray-200/60 bg-white p-5 flex items-center gap-4"
            >
              <Skeleton className="h-12 w-12" circle />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
          ))}
        </div>
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function ScoresPage() {
  const [scores, setScores] = useState<GolfScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [scoreValue, setScoreValue] = useState("");
  const [dateValue, setDateValue] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [scoresLocked, setScoresLocked] = useState(false);

  const fetchScores = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    setUserId(user.id);

    // Check if scores are locked (draw published this month)
    const now = new Date();
    const { data: publishedDraw } = await supabase
      .from("draws")
      .select("id")
      .eq("month", now.getMonth() + 1)
      .eq("year", now.getFullYear())
      .eq("status", "published")
      .maybeSingle();

    setScoresLocked(!!publishedDraw);

    const { data } = await supabase
      .from("golf_scores")
      .select("*")
      .eq("user_id", user.id)
      .order("played_at", { ascending: false })
      .limit(5);

    if (data) setScores(data as GolfScore[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const numericScore = parseInt(scoreValue, 10);

    if (isNaN(numericScore) || numericScore < 1 || numericScore > 45) {
      setError("Score must be a number between 1 and 45.");
      return;
    }

    if (!dateValue) {
      setError("Please select the date you played.");
      return;
    }

    if (!userId) {
      setError("You must be logged in to add a score.");
      return;
    }

    setSubmitting(true);

    try {
      // Route through API to enforce server-side lock check and validation
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: numericScore, played_at: dateValue }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to add score");
      } else {
        setSuccess("Score added successfully!");
        setScoreValue("");
        setDateValue(new Date().toISOString().split("T")[0]);
        await fetchScores();
        setTimeout(() => setSuccess(""), 3000);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <ScoresSkeleton />;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          My Scores
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage your 5 Stableford scores. These become your numbers in the monthly draw.
        </p>
      </motion.div>

      {/* Progress indicator */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardBody className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                <Hash className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {scores.length} of 5 scores entered
                </p>
                <p className="text-xs text-gray-400">
                  {scores.length === 5
                    ? "Adding a new score will replace your oldest one"
                    : `Enter ${5 - scores.length} more to complete your draw numbers`}
                </p>
              </div>
            </div>
            {/* Mini progress bar */}
            <div className="w-full sm:w-40">
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${(scores.length / 5) * 100}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </div>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ---- Score list ---- */}
        <div className="lg:col-span-3 space-y-3">
          {scores.length === 0 ? (
            <EmptyState />
          ) : (
            <AnimatePresence mode="popLayout">
              {scores.map((score, i) => (
                <motion.div
                  key={score.id}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  layout
                >
                  <Card hoverable>
                    <CardBody className="flex items-center gap-4 py-4">
                      {/* Score number ball */}
                      <div
                        className={cn(
                          "h-14 w-14 rounded-2xl flex items-center justify-center flex-shrink-0",
                          "bg-gradient-to-br font-bold text-xl tabular-nums",
                          i === 0
                            ? "from-emerald-600 to-emerald-500 text-white shadow-lg shadow-emerald-600/20"
                            : "from-gray-100 to-gray-50 text-gray-800 border border-gray-200/80"
                        )}
                      >
                        {score.score}
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-gray-900">
                            Score: {score.score} points
                          </p>
                          {i === 0 && (
                            <Badge variant="success">Latest</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Calendar className="h-3 w-3 text-gray-400" />
                          <p className="text-xs text-gray-400">
                            Played {formatDate(score.played_at)}
                          </p>
                        </div>
                      </div>

                      {/* Position */}
                      <div className="text-right">
                        <span className="text-xs font-medium text-gray-300 uppercase tracking-wider">
                          #{i + 1}
                        </span>
                      </div>
                    </CardBody>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* ---- Add score form ---- */}
        <motion.div variants={itemVariants} className="lg:col-span-2">
          {scoresLocked && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <Lock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">Scores Locked</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  This month&apos;s draw has been published. Your scores are locked until next month to ensure fair play.
                </p>
              </div>
            </div>
          )}
          <Card className="sticky top-8">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-gray-900">
                  Add New Score
                </h2>
              </div>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSubmit} className="space-y-5">
                <Input
                  label="Stableford Score"
                  type="number"
                  min={1}
                  max={45}
                  placeholder="Enter score (1-45)"
                  value={scoreValue}
                  onChange={(e) => {
                    setScoreValue(e.target.value);
                    setError("");
                  }}
                  hint="Stableford points from your round"
                  startAdornment={<Target className="h-4 w-4" />}
                />

                <Input
                  label="Date Played"
                  type="date"
                  value={dateValue}
                  onChange={(e) => setDateValue(e.target.value)}
                  max={new Date().toISOString().split("T")[0]}
                  startAdornment={<Calendar className="h-4 w-4" />}
                />

                {/* Feedback messages */}
                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      key="error"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5"
                    >
                      <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                      <p className="text-xs font-medium text-red-700">{error}</p>
                    </motion.div>
                  )}
                  {success && (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2.5"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                      <p className="text-xs font-medium text-emerald-700">
                        {success}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {scores.length >= 5 && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2.5">
                    <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700">
                      You already have 5 scores. Adding a new one will
                      automatically remove your oldest score.
                    </p>
                  </div>
                )}

                <Button
                  type="submit"
                  loading={submitting}
                  disabled={scoresLocked}
                  className="w-full"
                  size="lg"
                >
                  {submitting ? (
                    "Saving..."
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Add Score
                    </>
                  )}
                </Button>
              </form>
            </CardBody>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
