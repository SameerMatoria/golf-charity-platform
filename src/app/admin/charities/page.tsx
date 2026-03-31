"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Edit3,
  Trash2,
  Star,
  StarOff,
  Heart,
  ExternalLink,
  Image as ImageIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardBody, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Spinner } from "@/components/ui/loading";
import { useToast } from "@/components/ui/toast";
import { cn, formatCurrency } from "@/lib/utils";
import type { Charity } from "@/types";

/* ------------------------------------------------------------------ */
/*  Default empty form                                                 */
/* ------------------------------------------------------------------ */

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  short_description: "",
  category: "",
  image_url: "",
  featured: false,
};

type CharityForm = typeof emptyForm;

const categories = [
  "Health",
  "Education",
  "Environment",
  "Community",
  "Youth",
  "Sports",
  "Disability",
  "International",
  "Other",
];

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
} as const;

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
} as const;

/* ------------------------------------------------------------------ */
/*  Page component                                                     */
/* ------------------------------------------------------------------ */

export default function AdminCharitiesPage() {
  const toast = useToast();
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<CharityForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchCharities = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("charities")
      .select("*")
      .order("featured", { ascending: false })
      .order("name");

    if (!error && data) {
      setCharities(data as Charity[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchCharities();
  }, [fetchCharities]);

  /* ---- Open modal for add / edit ---- */
  const openAdd = () => {
    setEditId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (c: Charity) => {
    setEditId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description,
      short_description: c.short_description,
      category: c.category,
      image_url: c.image_url,
      featured: c.featured,
    });
    setShowModal(true);
  };

  /* ---- Save (create or update) ---- */
  const handleSave = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }
    setSaving(true);
    const supabase = createClient();

    if (editId) {
      const { error } = await supabase
        .from("charities")
        .update(form)
        .eq("id", editId);

      if (error) toast.error("Update failed: " + error.message);
      else toast.success("Charity updated");
    } else {
      const { error } = await supabase.from("charities").insert(form);

      if (error) toast.error("Create failed: " + error.message);
      else toast.success("Charity created");
    }

    setSaving(false);
    setShowModal(false);
    fetchCharities();
  };

  /* ---- Delete ---- */
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this charity?"))
      return;

    setDeleting(id);
    const supabase = createClient();
    const { error } = await supabase.from("charities").delete().eq("id", id);

    if (error) toast.error("Delete failed: " + error.message);
    else {
      toast.success("Charity deleted");
      fetchCharities();
    }
    setDeleting(null);
  };

  /* ---- Toggle featured ---- */
  const toggleFeatured = async (c: Charity) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("charities")
      .update({ featured: !c.featured })
      .eq("id", c.id);

    if (error) toast.error("Failed to toggle featured status");
    else {
      toast.success(
        c.featured ? "Removed from featured" : "Marked as featured"
      );
      fetchCharities();
    }
  };

  /* ---- Slug auto-generation ---- */
  const updateField = (key: keyof CharityForm, value: string | boolean) => {
    setForm((f) => {
      const next = { ...f, [key]: value };
      // auto-generate slug from name
      if (key === "name" && typeof value === "string" && !editId) {
        next.slug = value
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }
      return next;
    });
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
            Charity Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage partner charities on the platform.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Add Charity
        </Button>
      </div>

      {/* Charity grid */}
      {charities.length === 0 ? (
        <Card>
          <CardBody className="flex flex-col items-center justify-center py-20 text-gray-400">
            <Heart className="mb-3 h-10 w-10" />
            <p className="text-sm font-medium">No charities yet</p>
            <p className="text-xs">Add your first charity to get started.</p>
          </CardBody>
        </Card>
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          {charities.map((c) => (
            <motion.div key={c.id} variants={fadeUp}>
              <Card hoverable className="flex h-full flex-col overflow-hidden">
                {/* Image area */}
                <div className="relative h-40 bg-gradient-to-br from-emerald-100 to-emerald-50">
                  {c.image_url ? (
                    <img
                      src={c.image_url}
                      alt={c.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <ImageIcon className="h-12 w-12 text-emerald-300" />
                    </div>
                  )}

                  {/* Featured badge */}
                  {c.featured && (
                    <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white shadow-md">
                      <Star className="h-3 w-3" />
                      Featured
                    </div>
                  )}
                </div>

                <CardBody className="flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-900">
                      {c.name}
                    </h3>
                    <Badge variant="neutral">{c.category}</Badge>
                  </div>

                  <p className="line-clamp-2 text-sm text-gray-500">
                    {c.short_description || c.description}
                  </p>

                  <div className="flex items-center gap-4 pt-1 text-[13px]">
                    <div>
                      <span className="font-bold text-emerald-700">
                        {formatCurrency(c.total_raised)}
                      </span>{" "}
                      <span className="text-gray-400">raised</span>
                    </div>
                    <div>
                      <span className="font-bold text-gray-700">
                        {c.supporter_count}
                      </span>{" "}
                      <span className="text-gray-400">supporters</span>
                    </div>
                  </div>
                </CardBody>

                <CardFooter className="border-t border-gray-100 pt-3 gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleFeatured(c)}
                  >
                    {c.featured ? (
                      <StarOff className="h-3.5 w-3.5" />
                    ) : (
                      <Star className="h-3.5 w-3.5" />
                    )}
                    {c.featured ? "Unfeature" : "Feature"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(c)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    loading={deleting === c.id}
                    onClick={() => handleDelete(c.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Add / Edit modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editId ? "Edit Charity" : "Add Charity"}
        maxWidth="max-w-lg"
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          <Input
            label="Charity Name"
            placeholder="e.g. Cancer Research UK"
            value={form.name}
            onChange={(e) => updateField("name", e.target.value)}
          />

          <Input
            label="Slug"
            placeholder="cancer-research-uk"
            value={form.slug}
            onChange={(e) => updateField("slug", e.target.value)}
            hint="URL-friendly identifier. Auto-generated from name."
          />

          <Input
            label="Short Description"
            placeholder="Brief tagline (1 sentence)"
            value={form.short_description}
            onChange={(e) => updateField("short_description", e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              className={cn(
                "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm",
                "text-gray-900 placeholder:text-gray-400",
                "outline-none transition-all duration-150",
                "focus:ring-2 focus:ring-offset-0 focus:border-emerald-600 focus:ring-emerald-600/20",
                "hover:border-gray-400"
              )}
              rows={3}
              placeholder="Full description of the charity..."
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </div>

          <Select
            label="Category"
            value={form.category}
            onChange={(e) => updateField("category", e.target.value)}
          >
            <option value="">Select category...</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Input
            label="Image URL"
            placeholder="https://..."
            value={form.image_url}
            onChange={(e) => updateField("image_url", e.target.value)}
          />

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => updateField("featured", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-medium text-gray-700">
              Featured charity (shown prominently on homepage)
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
            <Button size="sm" loading={saving} onClick={handleSave}>
              {editId ? "Save Changes" : "Add Charity"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
