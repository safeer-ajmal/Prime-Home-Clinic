import Link from "next/link";
import { AppointmentStatus, EnrollmentStatus, Role } from "@prisma/client";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  MessageSquare,
  Plus,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";
import { calculateBmi, formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/layout/status-badge";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  const user = await requirePatient();

  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  const [profile, activeEnrollment, nextAppointment, latestWeights, unreadCount] = await Promise.all([
    prisma.patientProfile.findUnique({ where: { userId: user.id } }),
    prisma.programEnrollment.findFirst({
      where: { patientId: user.id, status: EnrollmentStatus.ACTIVE },
      include: { program: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.appointment.findFirst({
      where: {
        patientId: user.id,
        appointmentDate: { gte: todayUtc },
        status: {
          in: [
            AppointmentStatus.PENDING,
            AppointmentStatus.APPROVED,
            AppointmentStatus.RESCHEDULED,
          ],
        },
      },
      include: { timeSlot: true },
      orderBy: [{ appointmentDate: "asc" }, { createdAt: "asc" }],
    }),
    prisma.weightLog.findMany({
      where: { patientId: user.id },
      orderBy: { recordedAt: "desc" },
      take: 5,
    }),
    prisma.message.count({
      where: {
        patientId: user.id,
        senderRole: Role.ADMIN,
        isRead: false,
      },
    }),
  ]);

  const latestWeight = latestWeights[0]?.weightKg ?? profile?.currentWeightKg ?? null;
  const bmi = calculateBmi(latestWeight, profile?.heightCm);
  const needsProfile = !profile?.age || !profile?.heightCm || !profile?.currentWeightKg;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500">
            Your personal health overview, appointments, and weight loss milestones.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="sm">
            <Link href="/appointments/book">
              <Plus className="h-4 w-4" />
              Book Consultation
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/progress">
              <Scale className="h-4 w-4" />
              Log Weight
            </Link>
          </Button>
        </div>
      </div>

      {/* Onboarding Banner */}
      {needsProfile && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold text-clinic-900">Complete your patient health profile</p>
            <p className="text-sm text-clinic-700">
              Add your height, current weight, target weight, and medical history for tailored care.
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/profile">Update Profile</Link>
          </Button>
        </div>
      )}

      {/* Unread Message Notice */}
      {unreadCount > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5 text-wellness-600" />
            <p className="text-sm font-medium text-emerald-900">
              You have {unreadCount} unread message{unreadCount > 1 ? "s" : ""} from your clinic
              care team.
            </p>
          </div>
          <Button asChild size="sm" variant="wellness">
            <Link href="/messages">Open Messages</Link>
          </Button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Current Program */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Current Program</CardDescription>
              <Sparkles className="h-4 w-4 text-wellness-600" />
            </div>
            <CardTitle className="text-base">
              {activeEnrollment ? activeEnrollment.program.title : "No Active Program"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeEnrollment ? (
              <>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{activeEnrollment.program.durationWeeks} Weeks Plan</span>
                  <StatusBadge status={activeEnrollment.status} />
                </div>
                {activeEnrollment.endDate && (
                  <p className="text-xs text-slate-600">
                    Active through {formatDate(activeEnrollment.endDate)}
                  </p>
                )}
                <p className="text-xs font-medium text-clinic-700">
                  Paid: {formatCurrency(activeEnrollment.program.priceInr)}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">
                  Join a structured weight management program led by our doctors.
                </p>
                <Button asChild size="sm" variant="secondary" className="w-full">
                  <Link href="/programs">Browse Programs</Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Next Appointment */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Next Appointment</CardDescription>
              <CalendarDays className="h-4 w-4 text-clinic-600" />
            </div>
            <CardTitle className="text-base">
              {nextAppointment
                ? formatDate(nextAppointment.appointmentDate)
                : "No Upcoming Visit"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {nextAppointment ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700">
                    {nextAppointment.timeSlot.label}
                  </span>
                  <StatusBadge status={nextAppointment.status} />
                </div>
                <p className="line-clamp-2 text-xs text-slate-500">{nextAppointment.reason}</p>
                <Link
                  href="/appointments"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-clinic-600 hover:underline"
                >
                  Manage appointments <ArrowRight className="h-3 w-3" />
                </Link>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">
                  Schedule a general consultation or weight check-in.
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href="/appointments/book">Book Now</Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Latest Weight & Goal */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Latest Weight</CardDescription>
              <Activity className="h-4 w-4 text-clinic-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900">
              {latestWeight ? `${latestWeight} kg` : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-wellness-600" />
                Target: {profile?.targetWeightKg ? `${profile.targetWeightKg} kg` : "Not set"}
              </span>
              {bmi.value && (
                <span>
                  BMI: <strong>{bmi.value}</strong> ({bmi.category})
                </span>
              )}
            </div>
            {latestWeight && profile?.targetWeightKg && (
              <p className="text-slate-500">
                {latestWeight > profile.targetWeightKg
                  ? `${(latestWeight - profile.targetWeightKg).toFixed(1)} kg to reach target`
                  : "Target weight achieved!"}
              </p>
            )}
            <Link
              href="/progress"
              className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-clinic-600 hover:underline"
            >
              View progress history <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Weight Logs & Quick Support */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base">Recent Weight Entries</CardTitle>
              <CardDescription>Your latest logged measurements</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/progress">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {latestWeights.length === 0 ? (
              <p className="rounded-xl border border-dashed py-6 text-center text-sm text-slate-500">
                No weight logs yet. Add your starting weight in Progress.
              </p>
            ) : (
              <div className="divide-y">
                {latestWeights.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{entry.weightKg} kg</p>
                      {entry.note && <p className="text-xs text-slate-500">{entry.note}</p>}
                    </div>
                    <span className="text-xs text-slate-400">{formatDate(entry.recordedAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-sky-50/70 to-emerald-50/60">
          <CardHeader>
            <CardTitle className="text-base">Need Clinical Guidance?</CardTitle>
            <CardDescription>
              Reach out directly to our clinic team for nutrition swaps, symptom questions, or
              follow-up scheduling.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/messages">
                <MessageSquare className="h-4 w-4" />
                Message Clinic
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/profile">Edit Health Profile</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
