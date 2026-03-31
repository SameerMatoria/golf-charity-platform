"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  ChevronDown,
  LogOut,
  User,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { UserProfile } from "@/types";

const navLinks = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Charities", href: "/charities" },
  { label: "Prizes", href: "/#prizes" },
  { label: "Pricing", href: "/#pricing" },
];

const userMenuItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "My Profile", href: "/dashboard/settings", icon: User },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

interface NavbarProps {
  user?: UserProfile | null;
}

export default function Navbar({ user: userProp = null }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(userProp);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (userProp) { setUser(userProp); return; }
    async function fetchUser() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", authUser.id).single();
      if (data) setUser(data as UserProfile);
    }
    fetchUser();
  }, [userProp]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUser(null);
    setUserMenuOpen(false);
    router.push("/");
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          scrolled
            ? "bg-white/90 backdrop-blur-xl shadow-[0_1px_3px_rgba(0,0,0,0.06)] border-b border-emerald-900/5"
            : "bg-white/70 backdrop-blur-md"
        )}
      >
        <nav className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:px-8">
          {/* ---- Brand ---- */}
          <Link
            href="/"
            className="relative flex items-center gap-1 select-none"
          >
            <span className="text-[22px] font-extrabold tracking-tight text-emerald-900">
              Golf
            </span>
            <span className="text-[22px] font-extrabold tracking-tight text-amber-500">
              Gives
            </span>
            <span className="absolute -bottom-1 left-0 h-[2px] w-8 rounded-full bg-gradient-to-r from-emerald-600 to-amber-400" />
          </Link>

          {/* ---- Desktop links ---- */}
          <ul className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    "relative rounded-lg px-4 py-2 text-[14px] font-medium text-gray-700",
                    "transition-colors hover:text-emerald-800 hover:bg-emerald-50/60"
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* ---- Right side ---- */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              /* Logged-in: avatar + dropdown */
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className={cn(
                    "flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3",
                    "border border-gray-200 bg-white/70 backdrop-blur transition-all",
                    "hover:border-emerald-300 hover:shadow-sm",
                    userMenuOpen && "border-emerald-400 shadow-sm"
                  )}
                >
                  {user.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt=""
                      className="h-8 w-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-800 text-xs font-bold text-white">
                      {user.full_name?.charAt(0)?.toUpperCase() ?? "U"}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate text-[13px] font-medium text-gray-700">
                    {user.full_name?.split(" ")[0] ?? "Account"}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-gray-400 transition-transform duration-200",
                      userMenuOpen && "rotate-180"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.15, ease: "easeOut" }}
                      className={cn(
                        "absolute right-0 top-full mt-2 w-52 origin-top-right rounded-xl",
                        "border border-gray-100 bg-white py-1.5 shadow-xl shadow-black/[0.06]"
                      )}
                    >
                      <div className="border-b border-gray-100 px-3.5 pb-2.5 pt-2">
                        <p className="truncate text-[13px] font-semibold text-gray-900">
                          {user.full_name}
                        </p>
                        <p className="truncate text-[12px] text-gray-400">
                          {user.email}
                        </p>
                      </div>

                      {userMenuItems.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-gray-600 transition-colors hover:bg-emerald-50/60 hover:text-emerald-800"
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      ))}

                      <div className="my-1 border-t border-gray-100" />

                      <button
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-[13px] text-red-600 transition-colors hover:bg-red-50/60"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              /* Guest: login + sign up */
              <>
                <Link
                  href="/auth/login"
                  className="rounded-lg px-4 py-2 text-[14px] font-medium text-gray-700 transition-colors hover:text-emerald-800"
                >
                  Log in
                </Link>
                <Link
                  href="/auth/signup"
                  className={cn(
                    "rounded-lg px-5 py-2.5 text-[14px] font-semibold text-white",
                    "bg-gradient-to-r from-emerald-700 to-emerald-600",
                    "shadow-md shadow-emerald-900/20 transition-all",
                    "hover:shadow-lg hover:shadow-emerald-900/25 hover:brightness-110",
                    "active:scale-[0.97]"
                  )}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* ---- Mobile hamburger ---- */}
          <button
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-gray-100 md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </nav>
      </header>

      {/* ---- Mobile drawer ---- */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Scrim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />

            {/* Drawer panel */}
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className={cn(
                "fixed right-0 top-0 bottom-0 z-[70] w-[min(320px,85vw)]",
                "flex flex-col bg-white shadow-2xl"
              )}
            >
              {/* Drawer header */}
              <div className="flex h-[72px] items-center justify-between px-6">
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-1"
                >
                  <span className="text-[20px] font-extrabold tracking-tight text-emerald-900">
                    Golf
                  </span>
                  <span className="text-[20px] font-extrabold tracking-tight text-amber-500">
                    Gives
                  </span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="h-px bg-gray-100" />

              {/* Drawer links */}
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-6">
                {navLinks.map((link, i) => (
                  <motion.div
                    key={link.href}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * i, duration: 0.25 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-xl px-4 py-3 text-[15px] font-medium text-gray-700 transition-colors hover:bg-emerald-50/70 hover:text-emerald-800"
                    >
                      {link.label}
                    </Link>
                  </motion.div>
                ))}
              </nav>

              {/* Drawer footer / auth */}
              <div className="border-t border-gray-100 p-4">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-800 text-sm font-bold text-white">
                          {user.full_name?.charAt(0)?.toUpperCase() ?? "U"}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-gray-900">
                          {user.full_name}
                        </p>
                        <p className="truncate text-[12px] text-gray-400">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-emerald-800"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Go to Dashboard
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <Link
                      href="/auth/signup"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-600 py-3 text-[14px] font-semibold text-white shadow-md shadow-emerald-900/20"
                    >
                      Sign Up
                    </Link>
                    <Link
                      href="/auth/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center rounded-xl border border-gray-200 py-3 text-[14px] font-medium text-gray-700 transition-colors hover:bg-gray-50"
                    >
                      Log in
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
