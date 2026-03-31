"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  HeartHandshake,
  Check,
  Percent,
  DollarSign,
  Users,
  Globe,
  Sparkles,
  ArrowUpRight,
  Gift,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/loading";
import { cn, formatCurrency } from "@/lib/utils";
import { MIN_CHARITY_PERCENTAGE } from "@/lib/utils";
import type { UserProfile, Charity } from "@/types";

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
/*  Loading skeleton                                                   */
/* ------------------------------------------------------------------ */

function CharitySkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-16 w-16" circle />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200/60 bg-white p-5 space-y-3"
          >
            <Skeleton className="h-12 w-12" circle />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function CharityPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [charities, setCharities] = useState<Charity[]>([]);
  const [selectedCharity, setSelectedCharity] = useState<Charity | null>(null);
  const [showCharityList, setShowCharityList] = useState(false);
  const [percentage, setPercentage] = useState(MIN_CHARITY_PERCENTAGE);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [totalContributed, setTotalContributed] = useState(0);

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

      const [profileRes, charitiesRes, contribRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("charities").select("*").order("name"),
        supabase.from("charity_contributions").select("amount").eq("user_id", user.id),
      ]);

      if (profileRes.data) {
        const p = profileRes.data as UserProfile;
        setProfile(p);
        setPercentage(p.charity_percentage || MIN_CHARITY_PERCENTAGE);

        if (p.selected_charity_id && charitiesRes.data) {
          const match = (charitiesRes.data as Charity[]).find(
            (c) => c.id === p.selected_charity_id
          );
          if (match) setSelectedCharity(match);
        }
      }

      if (charitiesRes.data) setCharities(charitiesRes.data as Charity[]);
      if (contribRes.data) {
        const total = (contribRes.data as { amount: number }[]).reduce(
          (sum, c) => sum + Number(c.amount), 0
        );
        setTotalContributed(total);
      }

      setLoading(false);
    }

    fetchData();
  }, []);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveSuccess(false);

    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({
        selected_charity_id: selectedCharity?.id ?? null,
        charity_percentage: percentage,
      })
      .eq("id", profile.id);

    setSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSelectCharity = (charity: Charity) => {
    setSelectedCharity(charity);
    setShowCharityList(false);
  };

  if (loading) return <CharitySkeleton />;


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
          Charity
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Choose where your contribution goes and make a lasting impact.
        </p>
      </motion.div>

      {/* Contribution stats */}
      <motion.div variants={cardVariants}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardBody className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                <Percent className="h-5 w-5 text-emerald-700" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Your Rate</p>
                <p className="text-lg font-bold text-gray-900 tabular-nums">
                  {percentage}%
                </p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                <DollarSign className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">
                  Total Contributed
                </p>
                <p className="text-lg font-bold text-gray-900 tabular-nums">
                  {formatCurrency(totalContributed)}
                </p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center flex-shrink-0">
                <Heart className="h-5 w-5 text-rose-500" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">
                  Supporting
                </p>
                <p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
                  {selectedCharity?.name ?? "None selected"}
                </p>
              </div>
            </CardBody>
          </Card>
        </div>
      </motion.div>

      {/* Current charity selection */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-gray-900">
                Your Selected Charity
              </h2>
            </div>
          </CardHeader>
          <CardBody>
            {selectedCharity ? (
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center flex-shrink-0 border border-emerald-200/50">
                  {selectedCharity.logo_url ? (
                    <img
                      src={selectedCharity.logo_url}
                      alt={selectedCharity.name}
                      className="h-10 w-10 object-contain rounded-lg"
                    />
                  ) : (
                    <Heart className="h-7 w-7 text-emerald-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-semibold text-gray-900">
                      {selectedCharity.name}
                    </h3>
                    <Badge variant="success">Selected</Badge>
                  </div>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {selectedCharity.short_description}
                  </p>
                  <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {selectedCharity.supporter_count} supporters
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      {formatCurrency(selectedCharity.total_raised)} raised
                    </span>
                    {selectedCharity.website_url && (
                      <a
                        href={selectedCharity.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 transition-colors"
                      >
                        <Globe className="h-3 w-3" />
                        Website
                        <ArrowUpRight className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="h-14 w-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                  <HeartHandshake className="h-7 w-7 text-gray-300" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  No charity selected
                </h3>
                <p className="text-sm text-gray-500 max-w-sm mb-4">
                  Choose a charity to direct your contribution towards. A portion
                  of your subscription supports the causes you care about.
                </p>
              </div>
            )}
            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={() => setShowCharityList(!showCharityList)}
              >
                {selectedCharity ? "Change Charity" : "Select a Charity"}
              </Button>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* Charity list (expandable) */}
      <AnimatePresence>
        {showCharityList && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                  Available Charities
                </h2>
                <span className="text-xs text-gray-400">
                  {charities.length} organizations
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {charities.map((charity) => {
                  const isSelected = selectedCharity?.id === charity.id;
                  return (
                    <motion.div
                      key={charity.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Card
                        hoverable
                        className={cn(
                          "cursor-pointer transition-all",
                          isSelected &&
                            "ring-2 ring-emerald-500 border-emerald-200"
                        )}
                        onClick={() => handleSelectCharity(charity)}
                      >
                        <CardBody className="flex items-start gap-3">
                          <div
                            className={cn(
                              "h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0",
                              isSelected
                                ? "bg-emerald-100"
                                : "bg-gray-100"
                            )}
                          >
                            {charity.logo_url ? (
                              <img
                                src={charity.logo_url}
                                alt=""
                                className="h-7 w-7 object-contain rounded"
                              />
                            ) : (
                              <Heart
                                className={cn(
                                  "h-5 w-5",
                                  isSelected
                                    ? "text-emerald-600"
                                    : "text-gray-400"
                                )}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-semibold text-gray-900 truncate">
                                {charity.name}
                              </h3>
                              {isSelected && (
                                <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                              {charity.short_description}
                            </p>
                            <div className="flex items-center gap-3 mt-2">
                              <Badge variant="neutral">{charity.category}</Badge>
                            </div>
                          </div>
                        </CardBody>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contribution percentage */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-gray-900">
                Contribution Percentage
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-5">
            <p className="text-sm text-gray-500">
              Set the percentage of your winnings that goes directly to your
              chosen charity. Minimum {MIN_CHARITY_PERCENTAGE}%.
            </p>

            {/* Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-400">
                  {MIN_CHARITY_PERCENTAGE}%
                </span>
                <span className="text-2xl font-bold text-emerald-700 tabular-nums">
                  {percentage}%
                </span>
                <span className="text-xs font-medium text-gray-400">100%</span>
              </div>
              <input
                type="range"
                min={MIN_CHARITY_PERCENTAGE}
                max={100}
                step={5}
                value={percentage}
                onChange={(e) => setPercentage(parseInt(e.target.value, 10))}
                className={cn(
                  "w-full h-2 rounded-full appearance-none cursor-pointer",
                  "bg-gray-200 accent-emerald-600",
                  "[&::-webkit-slider-thumb]:appearance-none",
                  "[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5",
                  "[&::-webkit-slider-thumb]:rounded-full",
                  "[&::-webkit-slider-thumb]:bg-emerald-600",
                  "[&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-emerald-600/30",
                  "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white",
                  "[&::-webkit-slider-thumb]:cursor-pointer"
                )}
              />
              {/* Visual bar */}
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full"
                  animate={{
                    width: `${((percentage - MIN_CHARITY_PERCENTAGE) / (100 - MIN_CHARITY_PERCENTAGE)) * 100}%`,
                  }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>

            {/* Save */}
            <div className="flex items-center gap-3">
              <Button onClick={handleSave} loading={saving}>
                Save Changes
              </Button>
              <AnimatePresence>
                {saveSuccess && (
                  <motion.span
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1 text-xs font-medium text-emerald-600"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Saved successfully
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* Additional donation (placeholder) */}
      <motion.div variants={cardVariants}>
        <Card className="border-dashed border-2 border-gray-200 bg-gray-50/50">
          <CardBody className="flex flex-col items-center justify-center py-10 text-center">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-amber-100 to-amber-50 border border-amber-200/50 flex items-center justify-center mb-4">
              <Gift className="h-7 w-7 text-amber-500" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">
              Make an Additional Donation
            </h3>
            <p className="text-sm text-gray-500 max-w-md mb-5">
              Want to give more? Make a one-time donation directly to your chosen
              charity. 100% of your additional donation goes to the cause.
            </p>
            <Button variant="secondary" disabled>
              <Sparkles className="h-4 w-4" />
              Coming Soon
            </Button>
          </CardBody>
        </Card>
      </motion.div>
    </motion.div>
  );
}
