"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Target,
  Ticket,
  Trophy,
  HeartHandshake,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

const sidebarLinks = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    description: "Your summary",
  },
  {
    label: "My Scores",
    href: "/dashboard/scores",
    icon: Target,
    description: "Submit & track",
  },
  {
    label: "Draws",
    href: "/dashboard/draws",
    icon: Ticket,
    description: "Monthly entries",
  },
  {
    label: "Winnings",
    href: "/dashboard/winners",
    icon: Trophy,
    description: "Prizes & proof",
  },
  {
    label: "Charity",
    href: "/dashboard/charity",
    icon: HeartHandshake,
    description: "Your impact",
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    description: "Account & billing",
  },
];

function isActive(currentPath: string, href: string) {
  if (href === "/dashboard") return currentPath === "/dashboard";
  return currentPath.startsWith(href);
}

interface DashboardSidebarProps {
  currentPath: string;
}

export default function DashboardSidebar({
  currentPath,
}: DashboardSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (data?.role === "admin") setIsAdmin(true);
    }
    checkAdmin();
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-[72px] items-center gap-2 px-5">
        <Link href="/" className="flex items-center gap-1">
          <span className="text-[18px] font-extrabold tracking-tight text-emerald-900">
            Golf
          </span>
          <span className="text-[18px] font-extrabold tracking-tight text-amber-500">
            Gives
          </span>
        </Link>
        <span className="ml-1.5 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
          Player
        </span>
      </div>

      <div className="mx-4 h-px bg-gray-100" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="space-y-1">
          {sidebarLinks.map((link) => {
            const active = isActive(currentPath, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3.5 py-3",
                    "transition-all duration-150",
                    active
                      ? "bg-emerald-50 text-emerald-800"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                  )}
                >
                  {/* Active indicator bar */}
                  {active && (
                    <motion.span
                      layoutId="sidebar-active"
                      className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-emerald-600"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 30,
                      }}
                    />
                  )}

                  <link.icon
                    className={cn(
                      "h-[18px] w-[18px] shrink-0",
                      active
                        ? "text-emerald-700"
                        : "text-gray-400 group-hover:text-gray-600"
                    )}
                  />

                  <div className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-[14px] leading-tight",
                        active ? "font-semibold" : "font-medium"
                      )}
                    >
                      {link.label}
                    </span>
                    <span
                      className={cn(
                        "block text-[11px] leading-tight mt-0.5",
                        active ? "text-emerald-600/70" : "text-gray-400"
                      )}
                    >
                      {link.description}
                    </span>
                  </div>

                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-all",
                      active
                        ? "text-emerald-500 opacity-100"
                        : "text-gray-300 opacity-0 group-hover:opacity-100"
                    )}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom section */}
      <div className="border-t border-gray-100 p-4 space-y-1">
        {isAdmin && (
          <Link
            href="/admin"
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5",
              "text-[13px] font-medium text-amber-600",
              "transition-colors hover:bg-amber-50/70 hover:text-amber-700"
            )}
          >
            <Shield className="h-4 w-4" />
            Admin Panel
          </Link>
        )}
        <button
          onClick={handleSignOut}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5",
            "text-[13px] font-medium text-gray-400",
            "transition-colors hover:bg-red-50/70 hover:text-red-600"
          )}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 bottom-0 z-30 hidden w-[260px]",
          "border-r border-gray-100 bg-white",
          "lg:block"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile trigger */}
      <div className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center border-b border-gray-100 bg-white/90 px-4 backdrop-blur-lg lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="ml-3 flex items-center gap-1">
          <span className="text-[17px] font-extrabold tracking-tight text-emerald-900">
            Golf
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-amber-500">
            Gives
          </span>
        </div>
      </div>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="fixed left-0 top-0 bottom-0 z-[60] w-[280px] bg-white shadow-2xl"
            >
              {/* Close button */}
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close sidebar"
              >
                <X className="h-4 w-4" />
              </button>

              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
