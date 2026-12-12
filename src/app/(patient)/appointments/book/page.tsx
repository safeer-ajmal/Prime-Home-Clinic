"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarCheck, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/providers";
import { cn } from "@/lib/utils";

interface TimeSlotItem {
  id: string;
  label: string;
  isBooked: boolean;
}

export default function BookAppointmentPage() {
  const router = useRouter();
  const { toast } = useToast();

  const todayStr = new Date().toISOString().split("T")[0];
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [consultationType, setConsultationType] = useState("WEIGHT_LOSS_CONSULTATION");
  const [timeSlotId, setTimeSlotId] = useState("");
  const [reason, setReason] = useState("");

  const [slots, setSlots] = useState<TimeSlotItem[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchSlots() {
      setLoadingSlots(true);
      setTimeSlotId("");
      try {
        const res = await fetch(`/api/slots?date=${appointmentDate}`);
        const data = await res.json();
        setSlots(data.slots || []);
      } catch {
        toast({ title: "Unable to load time slots", variant: "error" });
      } finally {
        setLoadingSlots(false);
      }
    }
    if (appointmentDate) {
      fetchSlots();
    }
  }, [appointmentDate, toast]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!timeSlotId) {
      toast({ title: "Please choose an available time slot", variant: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointmentDate,
          timeSlotId,
          consultationType,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Booking failed", description: data.error, variant: "error" });
        return;
      }
      toast({
        title: "Appointment requested!",
        description: "Our clinic staff will confirm your slot shortly.",
        variant: "success",
      });
      router.push("/appointments");
      router.refresh();
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/appointments" aria-label="Back to appointments">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Book Consultation</h1>
          <p className="text-sm text-slate-500">
            Select a date, preferred time slot, and reason for your consultation.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarCheck className="h-5 w-5 text-clinic-600" />
            Appointment Details
          </CardTitle>
          <CardDescription>Clinic hours: 9:00 AM – 5:30 PM</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="appt-date">Preferred Date</Label>
                <Input
                  id="appt-date"
                  type="date"
                  required
                  min={todayStr}
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="appt-type">Consultation Type</Label>
                <Select
                  id="appt-type"
                  value={consultationType}
                  onChange={(e) => setConsultationType(e.target.value)}
                >
                  <option value="WEIGHT_LOSS_CONSULTATION">Weight Loss Consultation</option>
                  <option value="GENERAL_CONSULTATION">General Consultation</option>
                  <option value="FOLLOW_UP">Follow-up Session</option>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Available Time Slots</Label>
              {loadingSlots ? (
                <div className="flex items-center gap-2 py-4 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading slots...
                </div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-slate-500">No slots configured yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {slots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={slot.isBooked}
                      onClick={() => setTimeSlotId(slot.id)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all",
                        slot.isBooked
                          ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                          : timeSlotId === slot.id
                          ? "border-clinic-600 bg-clinic-50 font-semibold text-clinic-800 ring-1 ring-clinic-600"
                          : "border-slate-200 bg-white text-slate-700 hover:border-clinic-300 hover:bg-sky-50/40"
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5" />
                        {slot.label}
                      </span>
                      <span className="text-[11px]">
                        {slot.isBooked ? "Booked" : timeSlotId === slot.id ? "Selected" : "Open"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="appt-reason">Reason for Visit / Symptoms / Questions</Label>
              <Textarea
                id="appt-reason"
                required
                minLength={5}
                placeholder="Briefly describe your health concern or weight loss goal..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Appointment Request
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
