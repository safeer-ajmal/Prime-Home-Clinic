import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { ClinicLogo } from "@/components/layout/clinic-logo";
import { ProgramsClient } from "@/components/programs/programs-client";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const user = await getCurrentUser();

  const programs = await prisma.weightLossProgram.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { priceInr: "asc" },
  });

  const enrollments =
    user?.role === "PATIENT"
      ? await prisma.programEnrollment.findMany({
          where: { patientId: user.id },
          select: { id: true, programId: true, status: true },
        })
      : [];

  const content = (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Weight Loss Programs</h1>
        <p className="text-sm text-slate-500">
          Doctor-supervised metabolic and lifestyle plans tailored for lasting results.
        </p>
      </div>

      {programs.length === 0 ? (
        <div className="rounded-2xl border border-dashed py-12 text-center text-sm text-slate-500">
          No active programs available right now. Please check back soon.
        </div>
      ) : (
        <ProgramsClient
          programs={programs}
          enrollments={enrollments}
          isSignedIn={!!user}
          userRole={user?.role}
        />
      )}
    </div>
  );

  if (user) {
    return <AppShell mode={user.role === "ADMIN" ? "admin" : "patient"}>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-slate-50/70">
      <header className="border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Clinic Home" className="flex items-center">
            <ClinicLogo size="sm" className="h-11 w-11" />
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="h-4 w-4" />
                Home
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{content}</main>
    </div>
  );
}
