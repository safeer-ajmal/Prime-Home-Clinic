"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, Clock, Loader2, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/layout/status-badge";
import { useToast } from "@/components/providers";
import { formatDate } from "@/lib/utils";

interface AdminAppointment {
  id: string;
  appointmentDate: string;
  consultationType: string;
  reason: string;
  status: string;
  clinicNotes?: string | null;
  patient: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  timeSlot: {
    id: string;
    label: string;
  };
}

interface SlotOption {
  id: string;
  label: string;
  isBooked: boolean;
}

export default function AdminAppointmentsPage() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<AdminAppointment | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newSlotId, setNewSlotId] = useState("");
  const [clinicNotes, setClinicNotes] = useState("");
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [savingReschedule, setSavingReschedule] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/appointments?status=${statusFilter}`);
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAppointments(data.appointments || []);
    } catch {
      toast({ title: "Unable to load appointments", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    async function loadSlotsForDate() {
      if (!newDate) return;
      try {
        const res = await fetch(`/api/slots?date=${newDate}`);
        const data = await res.json();
        setSlots(data.slots || []);
      } catch {
        setSlots([]);
      }
    }
    loadSlotsForDate();
  }, [newDate]);

  async function updateStatus(id: string, status: string, extra?: Record<string, string>) {
    setActionId(id);
    try {
      const res = await fetch(`/api/admin/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Update failed", variant: "error" });
        return;
      }
      toast({ title: `Appointment ${status.toLowerCase()}`, variant: "success" });
      loadAppointments();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setActionId(null);
    }
  }

  function openReschedule(appt: AdminAppointment) {
    setRescheduleTarget(appt);
    setNewDate(appt.appointmentDate.split("T")[0]);
    setNewSlotId(appt.timeSlot.id);
    setClinicNotes(appt.clinicNotes || "");
  }

  async function handleRescheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setSavingReschedule(true);
    try {
      const res = await fetch(`/api/admin/appointments/${rescheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "RESCHEDULED",
          appointmentDate: newDate,
          timeSlotId: newSlotId,
          clinicNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Could not reschedule", variant: "error" });
        return;
      }
      setRescheduleTarget(null);
      toast({ title: "Appointment rescheduled", variant: "success" });
      loadAppointments();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSavingReschedule(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Appointments</h1>
          <p className="text-sm text-slate-500">
            Approve pending consultations, reschedule slots, or mark visits completed.
          </p>
        </div>
        <div className="w-full sm:w-52">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="RESCHEDULED">Rescheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : appointments.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No appointments match the selected filter.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <Card key={appt.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/patients/${appt.patient.id}`}
                      className="font-semibold text-slate-900 hover:text-clinic-600"
                    >
                      {appt.patient.name}
                    </Link>
                    <StatusBadge status={appt.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5 text-clinic-600" />
                      {formatDate(appt.appointmentDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-clinic-600" />
                      {appt.timeSlot.label}
                    </span>
                    <span>{appt.patient.email}</span>
                  </div>
                  <p className="text-sm text-slate-700">{appt.reason}</p>
                  {appt.clinicNotes && (
                    <p className="text-xs text-clinic-700">Note: {appt.clinicNotes}</p>
                  )}
                </div>

                {appt.status !== "CANCELLED" && appt.status !== "COMPLETED" && (
                  <div className="flex flex-wrap gap-2">
                    {appt.status !== "APPROVED" && (
                      <Button
                        size="sm"
                        variant="wellness"
                        disabled={actionId === appt.id}
                        onClick={() => updateStatus(appt.id, "APPROVED")}
                      >
                        {actionId === appt.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openReschedule(appt)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reschedule
                    </Button>
                    {(appt.status === "APPROVED" || appt.status === "RESCHEDULED") && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={actionId === appt.id}
                        onClick={() => updateStatus(appt.id, "COMPLETED")}
                      >
                        Mark Completed
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:bg-red-50"
                      disabled={actionId === appt.id}
                      onClick={() =>
                        updateStatus(appt.id, "CANCELLED", {
                          cancelReason: "Cancelled by clinic staff",
                        })
                      }
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reschedule Dialog */}
      <Dialog
        open={!!rescheduleTarget}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule Appointment</DialogTitle>
            <DialogDescription>
              Update date, slot, or add instructions for {rescheduleTarget?.patient.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRescheduleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="resch-date">New Date</Label>
              <Input
                id="resch-date"
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resch-slot">Time Slot</Label>
              <Select
                id="resch-slot"
                required
                value={newSlotId}
                onChange={(e) => setNewSlotId(e.target.value)}
              >
                {slots.map((slot) => (
                  <option
                    key={slot.id}
                    value={slot.id}
                    disabled={slot.isBooked && slot.id !== rescheduleTarget?.timeSlot.id}
                  >
                    {slot.label} {slot.isBooked ? "(Booked)" : ""}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resch-notes">Clinic Notes</Label>
              <Textarea
                id="resch-notes"
                placeholder="Optional note or video consultation instructions..."
                value={clinicNotes}
                onChange={(e) => setClinicNotes(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRescheduleTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={savingReschedule}>
                {savingReschedule && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
