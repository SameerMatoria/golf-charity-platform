"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Edit3,
  UserCheck,
  Filter,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loading";
import { useToast } from "@/components/ui/toast";
import { cn, formatDate } from "@/lib/utils";
import type { UserProfile } from "@/types";

const PAGE_SIZE = 12;

const statusBadge: Record<string, { variant: "success" | "warning" | "error" | "neutral"; label: string }> = {
  active: { variant: "success", label: "Active" },
  inactive: { variant: "neutral", label: "Inactive" },
  cancelled: { variant: "error", label: "Cancelled" },
  past_due: { variant: "warning", label: "Past Due" },
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
} as const;

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Edit modal state
  const [editUser, setEditUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", role: "user", subscription_status: "inactive" });
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    let query = supabase
      .from("profiles")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (search.trim()) {
      query = query.or(
        `full_name.ilike.%${search.trim()}%,email.ilike.%${search.trim()}%`
      );
    }

    if (statusFilter) {
      query = query.eq("subscription_status", statusFilter);
    }

    const { data, count, error } = await query;

    if (!error && data) {
      setUsers(data as UserProfile[]);
      setTotalCount(count ?? 0);
    }
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Reset to first page on filter change
  useEffect(() => {
    setPage(0);
  }, [search, statusFilter]);

  const openEdit = (user: UserProfile) => {
    setEditUser(user);
    setEditForm({
      full_name: user.full_name,
      role: user.role,
      subscription_status: user.subscription_status,
    });
  };

  const handleSaveEdit = async () => {
    if (!editUser) return;
    setSaving(true);
    const supabase = createClient();

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: editForm.full_name,
        role: editForm.role,
        subscription_status: editForm.subscription_status,
      })
      .eq("id", editUser.id);

    if (error) {
      toast.error("Failed to update user: " + error.message);
    } else {
      toast.success("User updated successfully");
      setEditUser(null);
      fetchUsers();
    }
    setSaving(false);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          User Management
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          View, search, and manage all registered users.
        </p>
      </div>

      {/* Filters bar */}
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card className="mb-6">
          <CardBody className="flex flex-wrap items-end gap-4">
            <div className="min-w-[240px] flex-1">
              <Input
                label="Search"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                startAdornment={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="w-48">
              <Select
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="cancelled">Cancelled</option>
                <option value="past_due">Past Due</option>
              </Select>
            </div>
            {(search || statusFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("");
                }}
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </CardBody>
        </Card>
      </motion.div>

      {/* Users table */}
      <motion.div variants={fadeUp} initial="hidden" animate="show">
        <Card>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <UserCheck className="mb-3 h-10 w-10" />
                <p className="text-sm font-medium">No users found</p>
                <p className="text-xs">Try adjusting your search or filters.</p>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/60">
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Name
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Email
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Plan
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Role
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Joined
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((user) => {
                    const sb = statusBadge[user.subscription_status] ?? statusBadge.inactive;
                    const isExpanded = expandedId === user.id;

                    return (
                      <motion.tr
                        key={user.id}
                        className={cn(
                          "group cursor-pointer transition-colors",
                          isExpanded ? "bg-emerald-50/30" : "hover:bg-gray-50/60"
                        )}
                        // @ts-expect-error - motion tr component
                        component="tr"
                      >
                        <td className="px-6 py-3.5">
                          <button
                            className="flex items-center gap-3 text-left"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : user.id)
                            }
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-800 text-[11px] font-bold text-white">
                              {user.full_name?.charAt(0)?.toUpperCase() ?? "U"}
                            </span>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {user.full_name || "Unnamed"}
                              </p>
                              {isExpanded && (
                                <p className="mt-0.5 text-[12px] text-gray-400">
                                  ID: {user.id.slice(0, 8)}...
                                </p>
                              )}
                            </div>
                            {isExpanded ? (
                              <ChevronUp className="ml-1 h-3.5 w-3.5 text-gray-300" />
                            ) : (
                              <ChevronDown className="ml-1 h-3.5 w-3.5 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-3.5 text-gray-600">
                          {user.email}
                        </td>
                        <td className="px-6 py-3.5">
                          <Badge variant={sb.variant}>{sb.label}</Badge>
                        </td>
                        <td className="px-6 py-3.5 text-gray-600 capitalize">
                          {user.subscription_plan || "None"}
                        </td>
                        <td className="px-6 py-3.5">
                          <Badge
                            variant={
                              user.role === "admin" ? "warning" : "neutral"
                            }
                          >
                            {user.role}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 text-gray-500 text-[13px]">
                          {formatDate(user.created_at)}
                        </td>
                        <td className="px-6 py-3.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(user);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4">
              <p className="text-[13px] text-gray-500">
                Showing {page * PAGE_SIZE + 1}–
                {Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}{" "}
                users
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <span className="text-sm font-medium text-gray-600">
                  {page + 1} / {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </motion.div>

      {/* Edit user modal */}
      <Modal
        isOpen={!!editUser}
        onClose={() => setEditUser(null)}
        title="Edit User"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <Input
            label="Full Name"
            value={editForm.full_name}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, full_name: e.target.value }))
            }
          />

          <Select
            label="Role"
            value={editForm.role}
            onChange={(e) =>
              setEditForm((f) => ({ ...f, role: e.target.value }))
            }
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </Select>

          <Select
            label="Subscription Status"
            value={editForm.subscription_status}
            onChange={(e) =>
              setEditForm((f) => ({
                ...f,
                subscription_status: e.target.value,
              }))
            }
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="cancelled">Cancelled</option>
            <option value="past_due">Past Due</option>
          </Select>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditUser(null)}
            >
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
