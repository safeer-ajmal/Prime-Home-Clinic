import Link from "next/link";
import { AppointmentStatus, EnrollmentStatus, Role } from "@prisma/client";
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/layout/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = await requireAdmin();

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  const [
    totalPatients,
    todaysAppointments,
    activePrograms,
    pendingAppointmentsCount,
    unreadMessagesCount,
    activeEnrollmentsCount,
  ] = await Promise.all([
    prisma.user.count({ where: { role: Role.PATIENT } }),
    prisma.appointment.findMany({
      where: {
        appointmentDate: todayUtc,
        status: { not: AppointmentStatus.CANCELLED },
      },
      include: {
        patient: { select: { id: true, name: true, phone: true } },
        timeSlot: true,
      },
      orderBy: { timeSlot: { sortOrder: "asc" } },
    }),
    prisma.weightLossProgram.count({
      where: { isActive: true, deletedAt: null },
    }),
    prisma.appointment.count({
      where: { status: AppointmentStatus.PENDING },
    }),
    prisma.message.count({
      where: { senderRole: Role.PATIENT, isRead: false },
    }),
    prisma.programEnrollment.count({
      where: { status: EnrollmentStatus.ACTIVE },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Overview
          </h1>
          <p className="text-sm text-slate-500">
            Signed in as {admin.name}. Today is {formatDate(todayUtc)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="sm">
            <Link href="/admin/appointments">Manage Appointments</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/programs">Manage Programs</Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Total Patients</CardDescription>
              <Users className="h-4 w-4 text-clinic-600" />
            </div>
            <CardTitle className="text-2xl font-bold">{totalPatients}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {activeEnrollmentsCount} active program enrollments
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Today&apos;s Appointments</CardDescription>
              <CalendarDays className="h-4 w-4 text-clinic-600" />
            </div>
            <CardTitle className="text-2xl font-bold">{todaysAppointments.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {pendingAppointmentsCount} pending approval overall
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Active Programs</CardDescription>
              <Sparkles className="h-4 w-4 text-wellness-600" />
            </div>
            <CardTitle className="text-2xl font-bold">{activePrograms}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Published weight loss plans
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Unread Messages</CardDescription>
              <MessageSquare className="h-4 w-4 text-wellness-600" />
            </div>
            <CardTitle className="text-2xl font-bold">{unreadMessagesCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            <Link href="/admin/messages" className="font-medium text-clinic-600 hover:underline">
              Open patient inbox
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Today's Schedule */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarClock className="h-5 w-5 text-clinic-600" />
              Today&apos;s Appointments
            </CardTitle>
            <CardDescription>Consultations scheduled for today</CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/appointments">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {todaysAppointments.length === 0 ? (
            <p className="rounded-xl border border-dashed py-8 text-center text-sm text-slate-500">
              No appointments scheduled for today.
            </p>
          ) : (
            <div className="divide-y">
              {todaysAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/patients/${appt.patient.id}`}
                        className="font-semibold text-slate-900 hover:text-clinic-600"
                      >
                        {appt.patient.name}
                      </Link>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {appt.timeSlot.label} • {appt.reason}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/appointments">Manage</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
