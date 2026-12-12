"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Edit2, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/providers";
import { formatCurrency } from "@/lib/utils";

interface AdminProgram {
  id: string;
  title: string;
  description: string;
  durationWeeks: number;
  priceInr: number;
  category: string;
  features: string[];
  isActive: boolean;
  _count: { enrollments: number };
}

export default function AdminProgramsPage() {
  const { toast } = useToast();
  const [programs, setPrograms] = useState<AdminProgram[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProgram | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState("8");
  const [priceInr, setPriceInr] = useState("4999");
  const [category, setCategory] = useState("Weight Loss");
  const [featuresText, setFeaturesText] = useState("");
  const [isActive, setIsActive] = useState(true);

  const loadPrograms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/programs");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setPrograms(data.programs || []);
    } catch {
      toast({ title: "Unable to load programs", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setDurationWeeks("8");
    setPriceInr("4999");
    setCategory("Weight Loss");
    setFeaturesText("Initial physician assessment\nCustom home nutrition plan\nBi-weekly check-ins");
    setIsActive(true);
    setDialogOpen(true);
  }

  function openEdit(program: AdminProgram) {
    setEditing(program);
    setTitle(program.title);
    setDescription(program.description);
    setDurationWeeks(String(program.durationWeeks));
    setPriceInr(String(program.priceInr));
    setCategory(program.category);
    setFeaturesText(program.features.join("\n"));
    setIsActive(program.isActive);
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const features = featuresText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const url = editing ? `/api/admin/programs/${editing.id}` : "/api/admin/programs";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          durationWeeks: Number(durationWeeks),
          priceInr: Number(priceInr),
          category,
          features,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Unable to save program", variant: "error" });
        return;
      }

      setDialogOpen(false);
      toast({
        title: editing ? "Program updated" : "Program created",
        variant: "success",
      });
      loadPrograms();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(program: AdminProgram) {
    try {
      const res = await fetch(`/api/admin/programs/${program.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !program.isActive }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({
        title: !program.isActive ? "Program published" : "Program hidden",
        variant: "success",
      });
      loadPrograms();
    } catch {
      toast({ title: "Failed to toggle status", variant: "error" });
    }
  }

  async function handleDelete(program: AdminProgram) {
    try {
      const res = await fetch(`/api/admin/programs/${program.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      toast({ title: "Program archived", variant: "success" });
      loadPrograms();
    } catch {
      toast({ title: "Failed to delete program", variant: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Weight Loss Programs
          </h1>
          <p className="text-sm text-slate-500">
            Create, edit, publish, or archive clinic care packages.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Program
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : programs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No programs yet. Click &quot;New Program&quot; to add your first weight loss plan.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {programs.map((program) => (
            <Card key={program.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={program.isActive ? "success" : "neutral"}>
                        {program.isActive ? "Active" : "Draft"}
                      </Badge>
                      <Badge variant="default">{program.durationWeeks} Weeks</Badge>
                    </div>
                    <CardTitle className="pt-1 text-lg">{program.title}</CardTitle>
                  </div>
                  <span className="text-lg font-bold text-clinic-700">
                    {formatCurrency(program.priceInr)}
                  </span>
                </div>
                <CardDescription>{program.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{program._count.enrollments} active enrollments</span>
                  <div className="flex items-center gap-2">
                    <span>Visible to patients</span>
                    <Switch
                      checked={program.isActive}
                      onCheckedChange={() => handleToggleActive(program)}
                    />
                  </div>
                </div>
                <div className="flex gap-2 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openEdit(program)}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => handleDelete(program)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Program" : "Create Weight Loss Program"}</DialogTitle>
            <DialogDescription>
              Configure duration, pricing, and included clinical features.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="prog-title">Program Title</Label>
              <Input
                id="prog-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="prog-weeks">Duration (weeks)</Label>
                <Input
                  id="prog-weeks"
                  type="number"
                  min={1}
                  max={104}
                  required
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prog-price">Price (INR)</Label>
                <Input
                  id="prog-price"
                  type="number"
                  min={0}
                  required
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prog-cat">Category</Label>
                <Input
                  id="prog-cat"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-desc">Description</Label>
              <Textarea
                id="prog-desc"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prog-features">Included Features (one per line)</Label>
              <Textarea
                id="prog-features"
                required
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border bg-slate-50 px-3.5 py-2.5">
              <Label htmlFor="prog-active" className="cursor-pointer">
                Publish immediately to patients
              </Label>
              <Switch id="prog-active" checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Changes" : "Create Program"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
