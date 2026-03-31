"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  CreditCard,
  Shield,
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  Calendar,
  Crown,
  Camera,
  ExternalLink,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/loading";
import { Modal } from "@/components/ui/modal";
import { cn, formatDate } from "@/lib/utils";
import { PLANS } from "@/lib/utils";
import type { UserProfile } from "@/types";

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

function SettingsSkeleton() {
  return (
    <div className="space-y-8 max-w-3xl">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-72" />
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4"
        >
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  );
}

/* ================================================================== */
/*  Page component                                                     */
/* ================================================================== */

export default function SettingsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile fields
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Subscription management
  const [managingSubscription, setManagingSubscription] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState("");

  // Cancel modal
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  /* ---------------------------------------------------------------- */
  /*  Fetch profile on mount                                           */
  /* ---------------------------------------------------------------- */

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

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) {
        const p = data as UserProfile;
        setProfile(p);
        setFullName(p.full_name || "");
        setAvatarUrl(p.avatar_url || "");
      }

      setLoading(false);
    }

    fetchData();
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Save profile                                                     */
  /* ---------------------------------------------------------------- */

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    setSaveSuccess(false);

    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        avatar_url: avatarUrl || null,
      })
      .eq("id", profile.id);

    setProfile((prev) =>
      prev ? { ...prev, full_name: fullName, avatar_url: avatarUrl || undefined } : prev
    );
    setSaving(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  /* ---------------------------------------------------------------- */
  /*  Change password                                                  */
  /* ---------------------------------------------------------------- */

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError("New password must be different from your current password.");
      return;
    }

    setChangingPassword(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        setPasswordError(error.message);
      } else {
        setPasswordSuccess("Password updated successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => setPasswordSuccess(""), 3000);
      }
    } catch {
      setPasswordError("Something went wrong. Please try again.");
    } finally {
      setChangingPassword(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Manage subscription (Stripe portal)                              */
  /* ---------------------------------------------------------------- */

  const handleManageSubscription = async () => {
    setManagingSubscription(true);
    setSubscriptionError("");

    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();

      if (!res.ok) {
        setSubscriptionError(data.error || "Failed to open billing portal.");
        return;
      }

      // Redirect to Stripe Customer Portal
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setSubscriptionError("Something went wrong. Please try again.");
    } finally {
      setManagingSubscription(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Cancel subscription                                              */
  /* ---------------------------------------------------------------- */

  const handleCancelSubscription = async () => {
    setCancelling(true);

    try {
      const res = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();

      if (!res.ok) {
        setCancelling(false);
        setShowCancelModal(false);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      // Fallback: close modal if the API call fails
      setCancelling(false);
      setShowCancelModal(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  if (loading) return <SettingsSkeleton />;

  const planInfo = profile?.subscription_plan
    ? PLANS[profile.subscription_plan]
    : null;
  const isActive = profile?.subscription_status === "active";

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8 max-w-3xl"
    >
      {/* ---- Header ---- */}
      <motion.div variants={cardVariants}>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          Settings
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage your profile, subscription, and account preferences.
        </p>
      </motion.div>

      {/* ================================================================ */}
      {/*  Profile Section                                                  */}
      {/* ================================================================ */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-gray-900">Profile</h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-5">
            {/* Avatar area */}
            <div className="flex items-center gap-4">
              <div className="relative group">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="h-16 w-16 rounded-2xl object-cover border-2 border-gray-100"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center border-2 border-emerald-500/20">
                    <span className="text-xl font-bold text-white">
                      {fullName?.charAt(0)?.toUpperCase() ?? "U"}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 rounded-2xl bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                  <Camera className="h-5 w-5 text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {fullName || "Your Name"}
                </p>
                <p className="text-xs text-gray-400">{profile?.email}</p>
              </div>
            </div>

            <div className="h-px bg-gray-100" />

            {/* Full Name */}
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              startAdornment={<User className="h-4 w-4" />}
            />

            {/* Email (read-only) */}
            <Input
              label="Email Address"
              value={profile?.email ?? ""}
              disabled
              startAdornment={<Mail className="h-4 w-4" />}
              hint="Email cannot be changed from this page"
            />

            {/* Avatar URL */}
            <Input
              label="Avatar URL"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              hint="Provide a URL for your profile photo"
            />

            {/* Save */}
            <div className="flex items-center gap-3 pt-2">
              <Button onClick={handleSaveProfile} loading={saving}>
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
                    Profile saved
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* ================================================================ */}
      {/*  Subscription Section                                             */}
      {/* ================================================================ */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-gray-900">
                Subscription
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-5">
            {/* Plan card */}
            <div
              className={cn(
                "rounded-xl border-2 p-5",
                isActive
                  ? "border-emerald-200 bg-emerald-50/50"
                  : "border-gray-200 bg-gray-50/50"
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "h-11 w-11 rounded-xl flex items-center justify-center",
                      isActive ? "bg-emerald-100" : "bg-gray-200"
                    )}
                  >
                    <Crown
                      className={cn(
                        "h-5 w-5",
                        isActive ? "text-emerald-700" : "text-gray-500"
                      )}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900">
                        {planInfo?.name ?? "No"} Plan
                      </p>
                      <Badge variant={isActive ? "success" : "warning"}>
                        {isActive
                          ? "Active"
                          : profile?.subscription_status?.replace("_", " ") ??
                            "Inactive"}
                      </Badge>
                    </div>
                    {planInfo && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {new Intl.NumberFormat("en-GB", {
                          style: "currency",
                          currency: "GBP",
                        }).format(planInfo.price)}
                        /{planInfo.interval}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {profile?.subscription_end_date && (
                <div className="flex items-center gap-1.5 mt-4 text-xs text-gray-500">
                  <Calendar className="h-3 w-3" />
                  <span>
                    {isActive ? "Renews" : "Expires"}{" "}
                    {formatDate(profile.subscription_end_date)}
                  </span>
                </div>
              )}
            </div>

            {/* Subscription error feedback */}
            <AnimatePresence>
              {subscriptionError && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5"
                >
                  <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
                  <p className="text-xs font-medium text-red-700">
                    {subscriptionError}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Manage Subscription button */}
            <Button
              variant="secondary"
              onClick={handleManageSubscription}
              loading={managingSubscription}
            >
              <CreditCard className="h-4 w-4" />
              Manage Subscription
              <ExternalLink className="h-3.5 w-3.5 ml-1 opacity-50" />
            </Button>
          </CardBody>
        </Card>
      </motion.div>

      {/* ================================================================ */}
      {/*  Password Section                                                 */}
      {/* ================================================================ */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-gray-900">
                Change Password
              </h2>
            </div>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleChangePassword} className="space-y-5">
              {/* Current password */}
              <Input
                label="Current Password"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setPasswordError("");
                }}
                placeholder="Enter current password"
                startAdornment={<Lock className="h-4 w-4" />}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="pointer-events-auto cursor-pointer text-gray-400 hover:text-gray-600"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              {/* New password */}
              <Input
                label="New Password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setPasswordError("");
                }}
                placeholder="At least 8 characters"
                hint="Use a strong, unique password"
                startAdornment={<Shield className="h-4 w-4" />}
                endAdornment={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="pointer-events-auto cursor-pointer text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                }
              />

              {/* Confirm password */}
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setPasswordError("");
                }}
                placeholder="Re-enter new password"
                startAdornment={<Shield className="h-4 w-4" />}
              />

              {/* Password strength indicator */}
              {newPassword.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-2"
                >
                  <p className="text-xs font-medium text-gray-500">
                    Password strength
                  </p>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((level) => {
                      const strength =
                        newPassword.length >= 12 &&
                        /[A-Z]/.test(newPassword) &&
                        /[0-9]/.test(newPassword) &&
                        /[^A-Za-z0-9]/.test(newPassword)
                          ? 4
                          : newPassword.length >= 10 &&
                            /[A-Z]/.test(newPassword) &&
                            /[0-9]/.test(newPassword)
                          ? 3
                          : newPassword.length >= 8
                          ? 2
                          : 1;
                      const active = level <= strength;
                      return (
                        <div
                          key={level}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-colors duration-300",
                            active
                              ? strength <= 1
                                ? "bg-red-400"
                                : strength === 2
                                ? "bg-amber-400"
                                : strength === 3
                                ? "bg-emerald-400"
                                : "bg-emerald-600"
                              : "bg-gray-200"
                          )}
                        />
                      );
                    })}
                  </div>
                  <p
                    className={cn(
                      "text-[11px] font-medium",
                      newPassword.length < 8
                        ? "text-red-500"
                        : newPassword.length >= 12 &&
                          /[A-Z]/.test(newPassword) &&
                          /[0-9]/.test(newPassword) &&
                          /[^A-Za-z0-9]/.test(newPassword)
                        ? "text-emerald-600"
                        : "text-amber-600"
                    )}
                  >
                    {newPassword.length < 8
                      ? "Too short - at least 8 characters required"
                      : newPassword.length >= 12 &&
                        /[A-Z]/.test(newPassword) &&
                        /[0-9]/.test(newPassword) &&
                        /[^A-Za-z0-9]/.test(newPassword)
                      ? "Strong password"
                      : "Consider adding uppercase, numbers, and symbols"}
                  </p>
                </motion.div>
              )}

              {/* Feedback messages */}
              <AnimatePresence mode="wait">
                {passwordError && (
                  <motion.div
                    key="pw-error"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5"
                  >
                    <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
                    <p className="text-xs font-medium text-red-700">
                      {passwordError}
                    </p>
                  </motion.div>
                )}
                {passwordSuccess && (
                  <motion.div
                    key="pw-success"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2.5"
                  >
                    <Check className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                    <p className="text-xs font-medium text-emerald-700">
                      {passwordSuccess}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button type="submit" variant="secondary" loading={changingPassword}>
                <Lock className="h-4 w-4" />
                Update Password
              </Button>
            </form>
          </CardBody>
        </Card>
      </motion.div>

      {/* ================================================================ */}
      {/*  Danger Zone                                                      */}
      {/* ================================================================ */}
      <motion.div variants={cardVariants}>
        <Card className="border-red-200/60">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <h2 className="text-base font-semibold text-gray-900">
                Danger Zone
              </h2>
            </div>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="rounded-xl border border-red-100 bg-red-50/50 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    Cancel Subscription
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    This will cancel your subscription at the end of the current
                    billing period. You will lose access to draws and features.
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowCancelModal(true)}
                  disabled={!isActive}
                >
                  Cancel Plan
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </motion.div>

      {/* ================================================================ */}
      {/*  Cancel confirmation modal                                        */}
      {/* ================================================================ */}
      <Modal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Cancel Subscription"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 border border-red-100 p-4">
            <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-800">
                Are you sure you want to cancel?
              </p>
              <p className="text-xs text-red-600 mt-1">
                You will still have access until{" "}
                {profile?.subscription_end_date
                  ? formatDate(profile.subscription_end_date)
                  : "the end of your billing period"}
                . After that, you will no longer be entered into draws or earn
                winnings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCancelModal(false)}
            >
              Keep Subscription
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={cancelling}
              onClick={handleCancelSubscription}
            >
              Yes, Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
