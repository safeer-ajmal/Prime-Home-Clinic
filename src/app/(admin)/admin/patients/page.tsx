"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/providers";

interface PatientSummary {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  patientProfile?: {
    currentWeightKg?: number | null;
    targetWeightKg?: number | null;
  } | null;
  enrollments: Array<{ program: { title: string } }>;
  weightLogs: Array<{ weightKg: number }>;
  _count: { appointments: number };
}

export default function AdminPatientsPage() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadPatients = useCallback(
    async (query: string) => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/patients?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error("Failed");
        const data = await res.json();
        setPatients(data.patients || []);
      } catch {
        toast({ title: "Unable to load patients", variant: "error" });
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, loadPatients]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manage Patients</h1>
          <p className="text-sm text-slate-500">
            View registered patients, active programs, and clinical progress.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : patients.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-slate-500">
            <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No patients found matching your search.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {patients.map((patient) => {
            const latestWeight =
              patient.weightLogs[0]?.weightKg ?? patient.patientProfile?.currentWeightKg;
            const activeProg = patient.enrollments[0]?.program.title;

            return (
              <Card key={patient.id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{patient.name}</h3>
                      {activeProg && <Badge variant="success">{activeProg}</Badge>}
                    </div>
                    <p className="text-xs text-slate-500">
                      {patient.email}
                      {patient.phone ? ` • ${patient.phone}` : ""}
                    </p>
                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                      <span>
                        Weight: <strong>{latestWeight ? `${latestWeight} kg` : "—"}</strong>
                      </span>
                      <span>
                        Goal:{" "}
                        <strong>
                          {patient.patientProfile?.targetWeightKg
                            ? `${patient.patientProfile.targetWeightKg} kg`
                            : "—"}
                        </strong>
                      </span>
                      <span>
                        Appointments: <strong>{patient._count.appointments}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/messages?patientId=${patient.id}`}>Message</Link>
                    </Button>
                    <Button asChild size="sm">
                      <Link href={`/admin/patients/${patient.id}`}>
                        View Profile <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
