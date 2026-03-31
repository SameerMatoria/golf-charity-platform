"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Play,
  Send,
  Loader2,
  CalendarDays,
  Sparkles,
  Shuffle,
  RefreshCw,
  Eye,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loading";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency, getMonthName } from "@/lib/utils";
import { generateWinningNumbers, calculatePrizePools } from "@/lib/draw-engine";
import type { Draw } from "@/types";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const statusConfig: Record<
  string,
  { variant: "neutral" | "warning" | "success"; label: string }
> = {
  pending: { variant: "neutral", label: "Pending" },
  simulated: { variant: "warning", label: "Simulated" },
  published: { variant: "success", label: "Published" },
};

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
} as const;

/* ------------------------------------------------------------------ */
/*  Winning number ball                                                */
/* ------------------------------------------------------------------ */

function NumberBall({
  num,
  size = "md",
}: {
  num: number;
  size?: "sm" | "md";
}) {
  return (
    <motion.span
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", damping: 14, stiffness: 300 }}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-bold",
        "bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950",
        "shadow-md shadow-amber-500/30",
        size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm"
      )}
    >
      {num}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminDrawsPage() {
  const toast = useToast();
  const [draws, setDraws] = useState<Draw[]>([]);
  const [loading, setLoading] = useState(true);

  // New draw form
  const [showCreate, setShowCreate] = useState(false);
  const [newMonth, setNewMonth] = useState(new Date().getMonth() + 1);
  const [newYear, setNewYear] = useState(currentYear);
  const [newType, setNewType] = useState<"random" | "algorithmic">("random");
  const [newPrizePool, setNewPrizePool] = useState(5000);
  const [creating, setCreating] = useState(false);

  // Simulation
  const [simulating, setSimulating] = useState<string | null>(null);
  const [simPreview, setSimPreview] = useState<{
    drawId: string;
    numbers: number[];
    pools: { fiveMatch: number; fourMatch: number; threeMatch: number };
  } | null>(null);

  const [publishing, setPublishing] = useState<string | null>(null);

  const fetchDraws = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("draws")
      .select("*")
      .order("year", { ascending: false })
      .order("month", { ascending: false });

    if (!error && data) {
      setDraws(data as Draw[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchDraws();
  }, [fetchDraws]);

  /* ---- Create a new draw ---- */
  const handleCreate = async () => {
    setCreating(true);
    const supabase = createClient();

    const { error } = await supabase.from("draws").insert({
      month: newMonth,
      year: newYear,
      draw_type: newType,
      status: "pending",
      winning_numbers: [],
      prize_pool_total: newPrizePool,
      five_match_pool: 0,
      four_match_pool: 0,
      three_match_pool: 0,
      jackpot_rollover: 0,
    });

    if (error) {
      toast.error("Failed to create draw: " + error.message);
    } else {
      toast.success("Draw created successfully");
      setShowCreate(false);
      fetchDraws();
    }
    setCreating(false);
  };

  /* ---- Run simulation ---- */
  const handleSimulate = async (draw: Draw) => {
    setSimulating(draw.id);

    // Fetch all user scores if algorithmic
    let allScores: number[] = [];
    if (draw.draw_type === "algorithmic") {
      const supabase = createClient();
      const { data } = await supabase.from("golf_scores").select("score");
      allScores = data?.map((s) => s.score) ?? [];
    }

    const numbers = generateWinningNumbers({
      type: draw.draw_type,
      allUserScores: allScores,
    });

    // Estimate prize pool (using total from draw or a reasonable default)
    const estimatedPool = draw.prize_pool_total || 5000;
    const pools = calculatePrizePools(estimatedPool, draw.jackpot_rollover || 0);

    // Save simulated numbers
    const supabase = createClient();
    await supabase
      .from("draws")
      .update({
        winning_numbers: numbers,
        status: "simulated",
        five_match_pool: pools.fiveMatch,
        four_match_pool: pools.fourMatch,
        three_match_pool: pools.threeMatch,
      })
      .eq("id", draw.id);

    setSimPreview({ drawId: draw.id, numbers, pools });
    setSimulating(null);
    fetchDraws();
    toast.success("Simulation complete — review results before publishing");
  };

  /* ---- Publish ---- */
  const handlePublish = async (drawId: string) => {
    setPublishing(drawId);
    const supabase = createClient();

    const { error } = await supabase
      .from("draws")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        executed_at: new Date().toISOString(),
      })
      .eq("id", drawId);

    if (error) {
      toast.error("Failed to publish: " + error.message);
    } else {
      toast.success("Draw published and visible to users!");
      if (simPreview?.drawId === drawId) setSimPreview(null);
      fetchDraws();
    }
    setPublishing(null);
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Draw Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create, simulate, and publish monthly draws.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" />
          Create New Draw
        </Button>
      </div>

      {/* Simulation preview banner */}
      <AnimatePresence>
        {simPreview && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 overflow-hidden"
          >
            <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50">
              <CardBody>
                <div className="flex flex-wrap items-center gap-4">
                  <Sparkles className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      Simulation Preview
                    </p>
                    <p className="text-[12px] text-amber-700">
                      These results are NOT yet visible to users.
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Winning Numbers:
                  </span>
                  {simPreview.numbers.map((n, i) => (
                    <NumberBall key={i} num={n} />
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-white/60 p-3 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      5-Match Pool
                    </p>
                    <p className="mt-1 text-lg font-bold text-emerald-700">
                      {formatCurrency(simPreview.pools.fiveMatch)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/60 p-3 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      4-Match Pool
                    </p>
                    <p className="mt-1 text-lg font-bold text-emerald-700">
                      {formatCurrency(simPreview.pools.fourMatch)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/60 p-3 text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      3-Match Pool
                    </p>
                    <p className="mt-1 text-lg font-bold text-emerald-700">
                      {formatCurrency(simPreview.pools.threeMatch)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <Button
                    size="sm"
                    loading={publishing === simPreview.drawId}
                    onClick={() => handlePublish(simPreview.drawId)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Publish Results
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSimPreview(null)}
                  >
                    Dismiss
                  </Button>
                </div>
              </CardBody>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Draws list */}
      {draws.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center py-20 text-gray-400">
            <CalendarDays className="mb-3 h-10 w-10" />
            <p className="text-sm font-medium">No draws created yet</p>
            <p className="text-xs">
              Create your first draw to get started.
            </p>
          </CardBody>
        </Card>
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {draws.map((draw) => {
            const sc = statusConfig[draw.status] ?? statusConfig.pending;

            return (
              <motion.div key={draw.id} variants={fadeUp}>
                <Card hoverable className="h-full flex flex-col">
                  <CardHeader className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {getMonthName(draw.month)} {draw.year}
                      </h3>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant={sc.variant}>{sc.label}</Badge>
                        <Badge variant="neutral">
                          {draw.draw_type === "random" ? (
                            <Shuffle className="mr-1 inline h-3 w-3" />
                          ) : (
                            <Sparkles className="mr-1 inline h-3 w-3" />
                          )}
                          {draw.draw_type}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  <CardBody className="flex-1 space-y-4">
                    {/* Winning numbers */}
                    {draw.winning_numbers && draw.winning_numbers.length > 0 ? (
                      <div>
                        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                          Winning Numbers
                        </p>
                        <div className="flex gap-2">
                          {draw.winning_numbers.map((n, i) => (
                            <NumberBall key={i} num={n} size="sm" />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3 text-[13px] text-gray-400">
                        <Shuffle className="h-4 w-4" />
                        Numbers not yet generated
                      </div>
                    )}

                    {/* Prize pool breakdown */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Prize Pool Breakdown
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-emerald-50/50 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase text-gray-400">
                            Total Pool
                          </p>
                          <p className="font-bold text-emerald-700">
                            {formatCurrency(draw.prize_pool_total)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-amber-50/50 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase text-gray-400">
                            Jackpot Roll
                          </p>
                          <p className="font-bold text-amber-700">
                            {formatCurrency(draw.jackpot_rollover)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-gray-50 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase text-gray-400">
                            5-Match
                          </p>
                          <p className="text-sm font-semibold text-gray-700">
                            {formatCurrency(draw.five_match_pool)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-gray-50 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase text-gray-400">
                            4-Match
                          </p>
                          <p className="text-sm font-semibold text-gray-700">
                            {formatCurrency(draw.four_match_pool)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardBody>

                  <CardFooter className="border-t border-gray-100 pt-4">
                    {draw.status === "pending" && (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={simulating === draw.id}
                        onClick={() => handleSimulate(draw)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Run Simulation
                      </Button>
                    )}
                    {draw.status === "simulated" && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={simulating === draw.id}
                          onClick={() => handleSimulate(draw)}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Re-simulate
                        </Button>
                        <Button
                          size="sm"
                          loading={publishing === draw.id}
                          onClick={() => handlePublish(draw.id)}
                        >
                          <Send className="h-3.5 w-3.5" />
                          Publish
                        </Button>
                      </>
                    )}
                    {draw.status === "published" && (
                      <div className="flex items-center gap-2 text-[13px] text-emerald-600">
                        <Eye className="h-4 w-4" />
                        Published{" "}
                        {draw.published_at
                          ? new Date(draw.published_at).toLocaleDateString(
                              "en-GB"
                            )
                          : ""}
                      </div>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Create draw modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create New Draw"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <Select
            label="Month"
            value={String(newMonth)}
            onChange={(e) => setNewMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {getMonthName(i + 1)}
              </option>
            ))}
          </Select>

          <Select
            label="Year"
            value={String(newYear)}
            onChange={(e) => setNewYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>

          <Select
            label="Draw Type"
            value={newType}
            onChange={(e) =>
              setNewType(e.target.value as "random" | "algorithmic")
            }
          >
            <option value="random">Random</option>
            <option value="algorithmic">Algorithmic (weighted)</option>
          </Select>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prize Pool (£)</label>
            <input
              type="number"
              min="0"
              step="100"
              value={newPrizePool}
              onChange={(e) => setNewPrizePool(Number(e.target.value))}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              placeholder="5000"
            />
            <p className="text-xs text-gray-400 mt-1">Total prize pool for this draw</p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </Button>
            <Button size="sm" loading={creating} onClick={handleCreate}>
              Create Draw
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
