"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ShieldX,
  CreditCard,
  Eye,
  Filter,
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loading";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency, formatDate, getMonthName } from "@/lib/utils";
import type { Winner } from "@/types";

/* ------------------------------------------------------------------ */
/*  Badge configs                                                      */
/* ------------------------------------------------------------------ */

const verificationBadge: Record<
  string,
  { variant: "neutral" | "info" | "success" | "error"; label: string }
> = {
  pending: { variant: "neutral", label: "Pending" },
  submitted: { variant: "info", label: "Submitted" },
  approved: { variant: "success", label: "Approved" },
  rejected: { variant: "error", label: "Rejected" },
};

const paymentBadge: Record<
  string,
  { variant: "neutral" | "success"; label: string }
> = {
  pending: { variant: "neutral", label: "Unpaid" },
  paid: { variant: "success", label: "Paid" },
};

const matchLabels: Record<number, string> = {
  3: "3-Match",
  4: "4-Match",
  5: "5-Match (Jackpot)",
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
} as const;

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminWinnersPage() {
  const toast = useToast();
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [verFilter, setVerFilter] = useState("");
  const [payFilter, setPayFilter] = useState("");

  // Proof image modal
  const [proofUrl, setProofUrl] = useState<string | null>(null);

  // Action loading
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchWinners = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    let query = supabase
      .from("winners")
      .select("*, user:profiles(*), draw:draws(*)")
      .order("created_at", { ascending: false });

    if (verFilter) {
      query = query.eq("verification_status", verFilter);
    }
    if (payFilter) {
      query = query.eq("payment_status", payFilter);
    }

    const { data, error } = await query;

    if (!error && data) {
      setWinners(data as Winner[]);
    }
    setLoading(false);
  }, [verFilter, payFilter]);

  useEffect(() => {
    fetchWinners();
  }, [fetchWinners]);

  /* ---- Actions ---- */
  const updateVerification = async (
    id: string,
    status: "approved" | "rejected"
  ) => {
    setActionId(id);
    const supabase = createClient();

    const { error } = await supabase
      .from("winners")
      .update({ verification_status: status })
      .eq("id", id);

    if (error) toast.error("Failed to update verification");
    else {
      toast.success(
        status === "approved"
          ? "Winner approved successfully"
          : "Winner rejected"
      );
      fetchWinners();
    }
    setActionId(null);
  };

  const markAsPaid = async (id: string) => {
    setActionId(id);
    const supabase = createClient();

    const { error } = await supabase
      .from("winners")
      .update({ payment_status: "paid" })
      .eq("id", id);

    if (error) toast.error("Failed to update payment status");
    else {
      toast.success("Marked as paid");
      fetchWinners();
    }
    setActionId(null);
  };

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Winners Management
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Verify winners, review proof screenshots, and manage payouts.
        </p>
      </div>

      {/* Filters */}
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card className="mb-6">
          <CardBody className="flex flex-wrap items-end gap-4">
            <div className="w-56">
              <Select
                label="Verification Status"
                value={verFilter}
                onChange={(e) => setVerFilter(e.target.value)}
              >
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="submitted">Submitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </Select>
            </div>
            <div className="w-48">
              <Select
                label="Payment Status"
                value={payFilter}
                onChange={(e) => setPayFilter(e.target.value)}
              >
                <option value="">All</option>
                <option value="pending">Unpaid</option>
                <option value="paid">Paid</option>
              </Select>
            </div>
            {(verFilter || payFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setVerFilter("");
                  setPayFilter("");
                }}
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </CardBody>
        </Card>
      </motion.div>

      {/* Winners table */}
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : winners.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <Trophy className="mb-3 h-10 w-10" />
                <p className="text-sm font-medium">No winners found</p>
                <p className="text-xs">
                  Adjust your filters or wait for upcoming draws.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/60">
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      User
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Draw
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Match
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Prize
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Verification
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Payment
                    </th>
                    <th className="px-5 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {winners.map((w) => {
                    const vb =
                      verificationBadge[w.verification_status] ??
                      verificationBadge.pending;
                    const pb =
                      paymentBadge[w.payment_status] ?? paymentBadge.pending;
                    const isProcessing = actionId === w.id;

                    return (
                      <tr
                        key={w.id}
                        className="group transition-colors hover:bg-gray-50/60"
                      >
                        {/* User */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-800 text-[11px] font-bold text-white">
                              {w.user?.full_name?.charAt(0)?.toUpperCase() ??
                                "U"}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900">
                                {w.user?.full_name ?? "Unknown"}
                              </p>
                              <p className="truncate text-[12px] text-gray-400">
                                {w.user?.email ?? ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Draw period */}
                        <td className="px-5 py-3.5 text-gray-600">
                          {w.draw
                            ? `${getMonthName(w.draw.month)} ${w.draw.year}`
                            : "N/A"}
                        </td>

                        {/* Match type */}
                        <td className="px-5 py-3.5">
                          <Badge
                            variant={
                              w.match_type === 5
                                ? "warning"
                                : w.match_type === 4
                                ? "success"
                                : "info"
                            }
                          >
                            {matchLabels[w.match_type] ?? `${w.match_type}-Match`}
                          </Badge>
                        </td>

                        {/* Prize */}
                        <td className="px-5 py-3.5 font-bold text-emerald-700">
                          {formatCurrency(w.prize_amount)}
                        </td>

                        {/* Verification */}
                        <td className="px-5 py-3.5">
                          <Badge variant={vb.variant}>{vb.label}</Badge>
                        </td>

                        {/* Payment */}
                        <td className="px-5 py-3.5">
                          <Badge variant={pb.variant}>{pb.label}</Badge>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {/* View proof */}
                            {w.proof_image_url && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setProofUrl(w.proof_image_url!)
                                }
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Proof
                              </Button>
                            )}

                            {/* Approve / Reject */}
                            {(w.verification_status === "pending" ||
                              w.verification_status === "submitted") && (
                              <>
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() =>
                                    updateVerification(w.id, "approved")
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() =>
                                    updateVerification(w.id, "rejected")
                                  }
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </Button>
                              </>
                            )}

                            {/* Mark as Paid */}
                            {w.verification_status === "approved" &&
                              w.payment_status === "pending" && (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() => markAsPaid(w.id)}
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  Mark Paid
                                </Button>
                              )}

                            {w.verification_status === "approved" &&
                              w.payment_status === "paid" && (
                                <span className="flex items-center gap-1 text-[12px] font-medium text-emerald-600">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Complete
                                </span>
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </motion.div>

      {/* Proof image modal */}
      <Modal
        isOpen={!!proofUrl}
        onClose={() => setProofUrl(null)}
        title="Scorecard Proof"
        maxWidth="max-w-2xl"
      >
        {proofUrl && (
          <div className="flex items-center justify-center">
            <img
              src={proofUrl}
              alt="Winner scorecard proof"
              className="max-h-[70vh] rounded-lg border border-gray-200 object-contain shadow-sm"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
