"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Trash2, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { WeightChart } from "@/components/progress/weight-chart";
import { useToast } from "@/components/providers";
import { formatDate } from "@/lib/utils";

interface WeightLogItem {
  id: string;
  weightKg: number;
  recordedAt: string;
  note?: string | null;
}

export default function ProgressPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<WeightLogItem[]>([]);
  const [targetWeightKg, setTargetWeightKg] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [weightKg, setWeightKg] = useState("");
  const [recordedAt, setRecordedAt] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/progress");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setLogs(data.logs || []);
      setTargetWeightKg(data.profile?.targetWeightKg ?? null);
    } catch {
      toast({ title: "Could not load weight logs", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddWeight(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weightKg: Number(weightKg),
          recordedAt,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Unable to save entry", variant: "error" });
        return;
      }
      setWeightKg("");
      setNote("");
      toast({ title: "Weight entry logged", variant: "success" });
      loadData();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/progress/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast({ title: "Failed to remove entry", variant: "error" });
        return;
      }
      toast({ title: "Entry removed", variant: "success" });
      loadData();
    } catch {
      toast({ title: "Network error", variant: "error" });
    }
  }

  const startWeight = logs[0]?.weightKg ?? null;
  const currentWeight = logs.length > 0 ? logs[logs.length - 1].weightKg : null;
  const totalChange =
    startWeight !== null && currentWeight !== null
      ? Number((currentWeight - startWeight).toFixed(1))
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Weight Progress</h1>
        <p className="text-sm text-slate-500">
          Log regular weigh-ins to track trends toward your target weight.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Starting</CardDescription>
            <CardTitle className="text-xl">{startWeight ? `${startWeight} kg` : "—"}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current</CardDescription>
            <CardTitle className="text-xl text-clinic-700">
              {currentWeight ? `${currentWeight} kg` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Target</CardDescription>
            <CardTitle className="text-xl text-wellness-600">
              {targetWeightKg ? `${targetWeightKg} kg` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Net Change</CardDescription>
            <CardTitle className="flex items-center gap-1.5 text-xl">
              <TrendingDown className="h-4 w-4 text-wellness-600" />
              {totalChange !== null ? `${totalChange > 0 ? "+" : ""}${totalChange} kg` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Add Entry Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Log Weight Entry</CardTitle>
            <CardDescription>Best recorded in the morning before breakfast.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddWeight} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="w-kg">Weight (kg)</Label>
                <Input
                  id="w-kg"
                  type="number"
                  step="0.1"
                  min={25}
                  max={350}
                  required
                  placeholder="e.g. 79.4"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="w-date">Date</Label>
                <Input
                  id="w-date"
                  type="date"
                  required
                  value={recordedAt}
                  onChange={(e) => setRecordedAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="w-note">Optional Note</Label>
                <Input
                  id="w-note"
                  placeholder="e.g. Morning weigh-in"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Entry
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Chart & History */}
        <div className="space-y-6 lg:col-span-2">
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <WeightChart logs={logs} targetWeightKg={targetWeightKg} />
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weight History</CardTitle>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">No entries recorded yet.</p>
              ) : (
                <div className="divide-y">
                  {[...logs].reverse().map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{entry.weightKg} kg</p>
                        <p className="text-xs text-slate-500">
                          {formatDate(entry.recordedAt)}
                          {entry.note ? ` • ${entry.note}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete weight entry"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
