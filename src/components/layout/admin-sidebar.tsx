"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Users,
  Ticket,
  HeartHandshake,
  Trophy,
  BarChart3,
  Shield,
  Menu,
  X,
  LogOut,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const adminLinks = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Draws",
    href: "/admin/draws",
    icon: Ticket,
  },
  {
    label: "Charities",
    href: "/admin/charities",
    icon: HeartHandshake,
  },
  {
    label: "Winners",
    href: "/admin/winners",
    icon: Trophy,
  },
  {
    label: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
  },
];

function isActive(currentPath: string, href: string) {
  if (href === "/admin") return currentPath === "/admin";
  return currentPath.startsWith(href);
}

interface AdminSidebarProps {
  currentPath: string;
}

export default function AdminSidebar({ currentPath }: AdminSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Header with admin badge */}
      <div className="px-5 pt-6 pb-4">
        <Link href="/" className="flex items-center gap-1">
          <span className="text-[18px] font-extrabold tracking-tight text-emerald-900">
            Golf
          </span>
          <span className="text-[18px] font-extrabold tracking-tight text-amber-500">
            Gives
          </span>
        </Link>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-900 to-emerald-800 px-3 py-2">
          <Shield className="h-4 w-4 text-amber-400" />
          <span className="text-[12px] font-bold uppercase tracking-widest text-emerald-100">
            Admin Panel
          </span>
        </div>
      </div>

      <div className="mx-4 h-px bg-gray-100" />

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="mb-3 px-3.5 text-[11px] font-bold uppercase tracking-widest text-gray-300">
          Management
        </p>
        <ul className="space-y-0.5">
          {adminLinks.map((link) => {
            const active = isActive(currentPath, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5",
                    "transition-all duration-150",
                    active
                      ? "bg-emerald-900 text-white shadow-md shadow-emerald-900/25"
                      : "text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                  )}
                >
                  {/* Glow effect on active */}
                  {active && (
                    <motion.span
                      layoutId="admin-sidebar-active"
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-900"
                      style={{ zIndex: -1 }}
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
                        ? "text-amber-400"
                        : "text-gray-400 group-hover:text-gray-600"
                    )}
                  />

                  <span
                    className={cn(
                      "flex-1 text-[14px]",
                      active ? "font-semibold text-white" : "font-medium"
                    )}
                  >
                    {link.label}
                  </span>

                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-all",
                      active
                        ? "text-emerald-400 opacity-100"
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
      <div className="border-t border-gray-100 p-4 space-y-2">
        <Link
          href="/dashboard"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5",
            "text-[13px] font-medium text-gray-400",
            "transition-colors hover:bg-emerald-50/70 hover:text-emerald-700"
          )}
        >
          <ExternalLink className="h-4 w-4" />
          Player Dashboard
        </Link>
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

      {/* Mobile trigger bar */}
      <div className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center border-b border-gray-100 bg-white/90 px-4 backdrop-blur-lg lg:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
          aria-label="Open admin sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="ml-3 flex items-center gap-2">
          <span className="text-[17px] font-extrabold tracking-tight text-emerald-900">
            Golf
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-amber-500">
            Gives
          </span>
          <Shield className="ml-1 h-4 w-4 text-amber-500" />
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
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-6 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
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
