"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Star,
  Clock,
  CheckCircle2,
  XCircle,
  DollarSign,
  Send,
  Link as LinkIcon,
  Inbox,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/loading";
import { cn, formatCurrency, getMonthName } from "@/lib/utils";
import type { Winner } from "@/types";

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

const itemVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, damping: 22, stiffness: 280 },
  },
} as const;

const fadeIn = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
} as const;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

type VerificationStatus = Winner["verification_status"];
type PaymentStatus = Winner["payment_status"];

function getVerificationBadge(status: VerificationStatus) {
  switch (status) {
    case "pending":
      return { label: "Pending", variant: "warning" as const, Icon: Clock };
    case "submitted":
      return { label: "Submitted", variant: "info" as const, Icon: Send };
    case "approved":
      return { label: "Approved", variant: "success" as const, Icon: CheckCircle2 };
    case "rejected":
      return { label: "Rejected", variant: "error" as const, Icon: XCircle };
  }
}

function getPaymentBadge(status: PaymentStatus) {
  switch (status) {
    case "pending":
      return { label: "Unpaid", variant: "neutral" as const, Icon: Clock };
    case "paid":
      return { label: "Paid", variant: "success" as const, Icon: DollarSign };
  }
}

function getMatchLabel(matchType: 3 | 4 | 5) {
  switch (matchType) {
    case 3:
      return "3-Number Match";
    case 4:
      return "4-Number Match";
    case 5:
      return "5-Number Match (Jackpot!)";
  }
}

function getMatchGradient(matchType: 3 | 4 | 5) {
  switch (matchType) {
    case 3:
      return "from-emerald-500 to-emerald-400";
    case 4:
      return "from-amber-500 to-yellow-400";
    case 5:
      return "from-yellow-400 to-amber-300";
  }
}

/* ------------------------------------------------------------------ */
/*  Status progression indicator                                       */
/* ------------------------------------------------------------------ */

const STATUS_STEPS: { key: string; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "submitted", label: "Submitted" },
  { key: "approved", label: "Approved" },
  { key: "paid", label: "Paid" },
];

function StatusProgression({
  verificationStatus,
  paymentStatus,
}: {
  verificationStatus: VerificationStatus;
  paymentStatus: PaymentStatus;
}) {
  const activeIndex = (() => {
    if (paymentStatus === "paid") return 3;
    if (verificationStatus === "rejected") return -1; // special
    if (verificationStatus === "approved") return 2;
    if (verificationStatus === "submitted") return 1;
    return 0;
  })();

  if (verificationStatus === "rejected") {
    return (
      <div className="flex items-center gap-2 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-100">
        <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
        <p className="text-xs font-medium text-red-700">
          Verification was rejected. Please contact support if you believe this
          is an error.
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 mt-3">
      {STATUS_STEPS.map((step, i) => {
        const isActive = i <= activeIndex;
        const isCurrent = i === activeIndex;
        return (
          <div key={step.key} className="flex items-center gap-1 flex-1">
            <div className="flex flex-col items-center flex-1">
              <div
                className={cn(
                  "h-1.5 w-full rounded-full transition-colors duration-500",
                  isActive
                    ? "bg-emerald-500"
                    : "bg-gray-200"
                )}
              />
              <span
                className={cn(
                  "text-[10px] mt-1 font-medium transition-colors",
                  isCurrent
                    ? "text-emerald-700"
                    : isActive
                      ? "text-emerald-500"
                      : "text-gray-400"
                )}
              >
                {step.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Proof submission form                                              */
/* ------------------------------------------------------------------ */

function ProofForm({
  winnerId,
  onSuccess,
}: {
  winnerId: string;
  onSuccess: () => void;
}) {
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!url.trim()) {
      setError("Please paste a link to your scorecard screenshot.");
      return;
    }

    // Basic URL validation
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        setError("URL must start with http:// or https://");
        return;
      }
    } catch {
      setError("Please enter a valid URL.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/winners/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ winner_id: winnerId, proof_image_url: url }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to submit proof.");
      } else {
        setUrl("");
        onSuccess();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      onSubmit={handleSubmit}
      className="mt-4 space-y-3 overflow-hidden"
    >
      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
        <div className="flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700">
            To verify your win, please submit a link to your scorecard
            screenshot. Our team will review it within 48 hours.
          </p>
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <LinkIcon className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
            placeholder="Paste link to your scorecard screenshot"
            className={cn(
              "w-full rounded-lg border bg-white py-2.5 pl-9 pr-3",
              "text-sm text-gray-900 placeholder:text-gray-400",
              "transition-colors duration-200",
              "focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400",
              error
                ? "border-red-300 focus:ring-red-500/30 focus:border-red-400"
                : "border-gray-200"
            )}
          />
        </div>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-2 text-xs text-red-600"
            >
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          type="submit"
          size="sm"
          loading={submitting}
          className="w-full"
        >
          {submitting ? (
            "Submitting..."
          ) : (
            <>
              <Send className="h-3.5 w-3.5" />
              Submit Proof
            </>
          )}
        </Button>
      </div>
    </motion.form>
  );
}

/* ------------------------------------------------------------------ */
/*  Empty state                                                        */
/* ------------------------------------------------------------------ */

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-emerald-50 to-amber-50 flex items-center justify-center mb-6 border border-emerald-100/60">
        <Trophy className="h-10 w-10 text-emerald-300" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        No winnings yet
      </h3>
      <p className="text-sm text-gray-500 max-w-sm leading-relaxed">
        Keep entering your scores! When your numbers match in a monthly draw,
        your winnings will appear here.
      </p>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

function WinnersSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14" circle />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
            <Skeleton className="h-1.5 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function WinnersPage() {
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedProof, setExpandedProof] = useState<string | null>(null);

  const fetchWinners = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("winners")
      .select("*, draw:draws(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (data) setWinners(data as Winner[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchWinners();
  }, [fetchWinners]);

  if (loading) return <WinnersSkeleton />;

  /* -- Summary stats -- */
  const totalWinnings = winners.reduce((sum, w) => sum + w.prize_amount, 0);
  const approvedCount = winners.filter(
    (w) => w.verification_status === "approved" || w.payment_status === "paid"
  ).length;
  const pendingCount = winners.filter(
    (w) =>
      w.verification_status === "pending" ||
      w.verification_status === "submitted"
  ).length;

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
          My Winnings
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Track your prize draw wins, submit verification, and monitor payouts.
        </p>
      </motion.div>

      {/* Summary cards */}
      {winners.length > 0 && (
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {/* Total winnings */}
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-amber-100 to-yellow-50 flex items-center justify-center border border-amber-200/50">
                <Trophy className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Winnings
                </p>
                <p className="text-xl font-bold text-gray-900 tabular-nums">
                  {formatCurrency(totalWinnings)}
                </p>
              </div>
            </CardBody>
          </Card>

          {/* Verified wins */}
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center border border-emerald-200/50">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Verified Wins
                </p>
                <p className="text-xl font-bold text-gray-900 tabular-nums">
                  {approvedCount}
                </p>
              </div>
            </CardBody>
          </Card>

          {/* Pending verification */}
          <Card>
            <CardBody className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-sky-100 to-sky-50 flex items-center justify-center border border-sky-200/50">
                <Clock className="h-6 w-6 text-sky-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pending
                </p>
                <p className="text-xl font-bold text-gray-900 tabular-nums">
                  {pendingCount}
                </p>
              </div>
            </CardBody>
          </Card>
        </motion.div>
      )}

      {/* Winners list */}
      {winners.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {winners.map((winner) => {
              const draw = winner.draw;
              const vBadge = getVerificationBadge(winner.verification_status);
              const pBadge = getPaymentBadge(winner.payment_status);
              const matchGradient = getMatchGradient(winner.match_type);
              const isProofOpen = expandedProof === winner.id;
              const canSubmitProof =
                winner.verification_status === "pending";

              return (
                <motion.div key={winner.id} variants={fadeIn} layout>
                  <Card hoverable>
                    <CardBody className="space-y-3">
                      {/* Top row */}
                      <div className="flex items-start gap-4">
                        {/* Match type icon */}
                        <div
                          className={cn(
                            "h-14 w-14 rounded-2xl flex flex-col items-center justify-center flex-shrink-0",
                            "bg-gradient-to-br text-white shadow-lg",
                            matchGradient,
                            winner.match_type === 5
                              ? "shadow-yellow-400/30"
                              : winner.match_type === 4
                                ? "shadow-amber-500/20"
                                : "shadow-emerald-500/20"
                          )}
                        >
                          <Star
                            className={cn(
                              "h-5 w-5",
                              winner.match_type === 5 && "fill-white"
                            )}
                          />
                          <span className="text-[10px] font-bold leading-none mt-0.5">
                            {winner.match_type}/{5}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-gray-900">
                              {getMatchLabel(winner.match_type)}
                            </p>
                            {winner.match_type === 5 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-100 to-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-300/40">
                                <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                JACKPOT
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {draw
                              ? `${getMonthName(draw.month)} ${draw.year} Draw`
                              : "Draw details unavailable"}
                          </p>
                        </div>

                        {/* Prize amount */}
                        <div className="text-right flex-shrink-0">
                          <p
                            className={cn(
                              "text-lg font-bold tabular-nums",
                              winner.match_type === 5
                                ? "text-amber-600"
                                : "text-emerald-700"
                            )}
                          >
                            {formatCurrency(winner.prize_amount)}
                          </p>
                        </div>
                      </div>

                      {/* Badges row */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={vBadge.variant}>
                          <vBadge.Icon className="h-3 w-3" />
                          {vBadge.label}
                        </Badge>
                        <Badge variant={pBadge.variant}>
                          <pBadge.Icon className="h-3 w-3" />
                          {pBadge.label}
                        </Badge>

                        {/* Submit proof button */}
                        {canSubmitProof && (
                          <button
                            onClick={() =>
                              setExpandedProof(isProofOpen ? null : winner.id)
                            }
                            className={cn(
                              "ml-auto inline-flex items-center gap-1.5",
                              "rounded-lg px-3 py-1.5",
                              "text-xs font-semibold",
                              "transition-all duration-200",
                              isProofOpen
                                ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-100 hover:ring-emerald-200"
                            )}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {isProofOpen ? "Cancel" : "Submit Proof"}
                          </button>
                        )}
                      </div>

                      {/* Status progression */}
                      <StatusProgression
                        verificationStatus={winner.verification_status}
                        paymentStatus={winner.payment_status}
                      />

                      {/* Proof form (expandable) */}
                      <AnimatePresence>
                        {isProofOpen && canSubmitProof && (
                          <ProofForm
                            winnerId={winner.id}
                            onSuccess={() => {
                              setExpandedProof(null);
                              fetchWinners();
                            }}
                          />
                        )}
                      </AnimatePresence>
                    </CardBody>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
