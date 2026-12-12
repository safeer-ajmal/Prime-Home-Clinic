"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Loader2, Plus, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/layout/status-badge";
import { useToast } from "@/components/providers";
import { formatDate } from "@/lib/utils";

interface AppointmentItem {
  id: string;
  appointmentDate: string;
  consultationType: string;
  reason: string;
  status: string;
  clinicNotes?: string | null;
  cancelReason?: string | null;
  timeSlot: {
    id: string;
    label: string;
  };
}

const TYPE_LABELS: Record<string, string> = {
  GENERAL_CONSULTATION: "General Consultation",
  WEIGHT_LOSS_CONSULTATION: "Weight Loss Consultation",
  FOLLOW_UP: "Follow-up Visit",
};

export default function PatientAppointmentsPage() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadAppointments = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      setAppointments(data.appointments || []);
    } catch {
      toast({ title: "Could not load appointments", variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function handleCancel(id: string) {
    setCancellingId(id);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancelReason: "Cancelled by patient" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Unable to cancel", variant: "error" });
        return;
      }
      toast({ title: "Appointment cancelled", variant: "success" });
      loadAppointments();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setCancellingId(null);
    }
  }

  const upcoming = appointments.filter((a) =>
    ["PENDING", "APPROVED", "RESCHEDULED"].includes(a.status)
  );
  const past = appointments.filter((a) => ["COMPLETED", "CANCELLED"].includes(a.status));

  function renderList(items: AppointmentItem[], allowCancel: boolean) {
    if (items.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-slate-500">
            {allowCancel
              ? "You have no upcoming appointments. Book a consultation slot to get started."
              : "No past or cancelled appointments yet."}
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((appt) => (
          <Card key={appt.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    {TYPE_LABELS[appt.consultationType] || appt.consultationType}
                  </CardTitle>
                  <CardDescription className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <CalendarDays className="h-3.5 w-3.5 text-clinic-600" />
                      {formatDate(appt.appointmentDate)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-clinic-600" />
                      {appt.timeSlot.label}
                    </span>
                  </CardDescription>
                </div>
                <StatusBadge status={appt.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-slate-600">{appt.reason}</p>
              {appt.clinicNotes && (
                <div className="rounded-lg bg-sky-50 p-2.5 text-xs text-clinic-900">
                  <span className="font-semibold">Clinic Note:</span> {appt.clinicNotes}
                </div>
              )}
              {appt.cancelReason && appt.status === "CANCELLED" && (
                <p className="text-xs text-red-600">Reason: {appt.cancelReason}</p>
              )}
              {allowCancel && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  disabled={cancellingId === appt.id}
                  onClick={() => handleCancel(appt.id)}
                >
                  {cancellingId === appt.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  Cancel Appointment
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Appointments</h1>
          <p className="text-sm text-slate-500">
            View upcoming sessions, clinic updates, and past consultation records.
          </p>
        </div>
        <Button asChild>
          <Link href="/appointments/book">
            <Plus className="h-4 w-4" />
            Book Consultation
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <Tabs defaultValue="upcoming">
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past &amp; Cancelled ({past.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming">{renderList(upcoming, true)}</TabsContent>
          <TabsContent value="past">{renderList(past, false)}</TabsContent>
        </Tabs>
      )}
    </div>
  );
}
