import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageSquare, Phone } from "lucide-react";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { calculateBmi, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/layout/status-badge";
import { WeightChart } from "@/components/progress/weight-chart";

export const dynamic = "force-dynamic";

export default async function AdminPatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;

  const patient = await prisma.user.findFirst({
    where: { id, role: Role.PATIENT },
    include: {
      patientProfile: true,
      weightLogs: { orderBy: { recordedAt: "asc" } },
      enrollments: {
        include: { program: true },
        orderBy: { createdAt: "desc" },
      },
      appointments: {
        include: { timeSlot: true },
        orderBy: { appointmentDate: "desc" },
      },
    },
  });

  if (!patient) {
    notFound();
  }

  const profile = patient.patientProfile;
  const latestWeight =
    patient.weightLogs[patient.weightLogs.length - 1]?.weightKg ?? profile?.currentWeightKg ?? null;
  const bmi = calculateBmi(latestWeight, profile?.heightCm);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/admin/patients" aria-label="Back to patients">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{patient.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {patient.email}
              </span>
              {patient.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> {patient.phone}
                </span>
              )}
            </div>
          </div>
        </div>
        <Button asChild size="sm">
          <Link href={`/admin/messages?patientId=${patient.id}`}>
            <MessageSquare className="h-4 w-4" />
            Message Patient
          </Link>
        </Button>
      </div>

      {/* Clinical Profile Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Age / Gender</CardDescription>
            <CardTitle className="text-base">
              {profile?.age ? `${profile.age} yrs` : "—"} {profile?.gender ? `• ${profile.gender}` : ""}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Height</CardDescription>
            <CardTitle className="text-base">
              {profile?.heightCm ? `${profile.heightCm} cm` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current Weight</CardDescription>
            <CardTitle className="text-base text-clinic-700">
              {latestWeight ? `${latestWeight} kg` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Target Weight</CardDescription>
            <CardTitle className="text-base text-wellness-600">
              {profile?.targetWeightKg ? `${profile.targetWeightKg} kg` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>BMI</CardDescription>
            <CardTitle className="text-base">
              {bmi.value ? `${bmi.value} (${bmi.category})` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Medical History &amp; Goals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Medical History
              </p>
              <p className="mt-1 text-slate-700">
                {profile?.medicalHistory || "No medical history recorded."}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Goals</p>
              <p className="mt-1 text-slate-700">{profile?.goals || "No goals specified."}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Program Enrollments</CardTitle>
          </CardHeader>
          <CardContent>
            {patient.enrollments.length === 0 ? (
              <p className="text-sm text-slate-500">No program enrollments yet.</p>
            ) : (
              <div className="divide-y">
                {patient.enrollments.map((enr) => (
                  <div key={enr.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{enr.program.title}</p>
                      <p className="text-xs text-slate-500">
                        {enr.startDate ? `Started ${formatDate(enr.startDate)}` : "Awaiting activation"}
                      </p>
                    </div>
                    <StatusBadge status={enr.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weight Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Weight Progress</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <WeightChart logs={patient.weightLogs} targetWeightKg={profile?.targetWeightKg} />
          {patient.weightLogs.length > 0 && (
            <div className="divide-y border-t pt-2">
              {[...patient.weightLogs].reverse().map((log) => (
                <div key={log.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="font-medium text-slate-800">{log.weightKg} kg</span>
                  <span className="text-xs text-slate-500">
                    {formatDate(log.recordedAt)}
                    {log.note ? ` — ${log.note}` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appointments */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appointment History</CardTitle>
        </CardHeader>
        <CardContent>
          {patient.appointments.length === 0 ? (
            <p className="text-sm text-slate-500">No appointments booked.</p>
          ) : (
            <div className="divide-y">
              {patient.appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {formatDate(appt.appointmentDate)} • {appt.timeSlot.label}
                    </p>
                    <p className="text-xs text-slate-500">{appt.reason}</p>
                  </div>
                  <StatusBadge status={appt.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
