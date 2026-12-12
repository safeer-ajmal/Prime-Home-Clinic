"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Save, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/providers";
import { calculateBmi } from "@/lib/utils";

export default function PatientProfilePage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [currentWeightKg, setCurrentWeightKg] = useState("");
  const [targetWeightKg, setTargetWeightKg] = useState("");
  const [medicalHistory, setMedicalHistory] = useState("");
  const [goals, setGoals] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/patient/profile");
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();
        setName(data.name || "");
        setEmail(data.email || "");
        setPhone(data.phone || "");
        const p = data.patientProfile;
        if (p) {
          setAge(p.age != null ? String(p.age) : "");
          setGender(p.gender || "");
          setHeightCm(p.heightCm != null ? String(p.heightCm) : "");
          setCurrentWeightKg(p.currentWeightKg != null ? String(p.currentWeightKg) : "");
          setTargetWeightKg(p.targetWeightKg != null ? String(p.targetWeightKg) : "");
          setMedicalHistory(p.medicalHistory || "");
          setGoals(p.goals || "");
        }
      } catch {
        toast({ title: "Unable to load profile", variant: "error" });
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [toast]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/patient/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          age: age ? Number(age) : null,
          gender: gender || null,
          heightCm: heightCm ? Number(heightCm) : null,
          currentWeightKg: currentWeightKg ? Number(currentWeightKg) : null,
          targetWeightKg: targetWeightKg ? Number(targetWeightKg) : null,
          medicalHistory: medicalHistory || null,
          goals: goals || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not save profile",
          description: data.error || "Please check your inputs.",
          variant: "error",
        });
        return;
      }
      toast({ title: "Profile updated", variant: "success" });
    } catch {
      toast({ title: "Network error", variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  const bmi = calculateBmi(
    currentWeightKg ? Number(currentWeightKg) : null,
    heightCm ? Number(heightCm) : null
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patient Health Profile</h1>
        <p className="text-sm text-slate-500">
          Keep your measurements, medical history, and wellness goals accurate for your care team.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCheck className="h-5 w-5 text-clinic-600" />
              Personal &amp; Clinical Details
            </CardTitle>
            <CardDescription>All fields are private and shared only with clinic staff.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input
                    id="prof-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-email">Email</Label>
                  <Input id="prof-email" value={email} disabled className="bg-slate-50" />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone">Phone Number</Label>
                  <Input
                    id="prof-phone"
                    placeholder="+919876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-age">Age (years)</Label>
                  <Input
                    id="prof-age"
                    type="number"
                    min={12}
                    max={120}
                    placeholder="e.g. 32"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-gender">Gender</Label>
                  <Select
                    id="prof-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option value="">Select gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </Select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-height">Height (cm)</Label>
                  <Input
                    id="prof-height"
                    type="number"
                    step="0.1"
                    min={80}
                    max={260}
                    placeholder="e.g. 172"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-weight">Current Weight (kg)</Label>
                  <Input
                    id="prof-weight"
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    placeholder="e.g. 82.5"
                    value={currentWeightKg}
                    onChange={(e) => setCurrentWeightKg(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-target">Target Weight (kg)</Label>
                  <Input
                    id="prof-target"
                    type="number"
                    step="0.1"
                    min={25}
                    max={350}
                    placeholder="e.g. 72"
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-history">Medical History &amp; Medications</Label>
                <Textarea
                  id="prof-history"
                  placeholder="Allergies, ongoing conditions (e.g. PCOS, thyroid, hypertension), current medications..."
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-goals">Personal Health &amp; Weight Goals</Label>
                <Textarea
                  id="prof-goals"
                  placeholder="Describe what you hope to achieve over the next 3 months..."
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                />
              </div>

              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Health Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-sky-100 bg-sky-50/50">
            <CardHeader>
              <CardTitle className="text-base">Body Mass Index (BMI)</CardTitle>
              <CardDescription>Auto-calculated from height and weight</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-3xl font-bold text-clinic-700">
                {bmi.value !== null ? bmi.value : "—"}
              </p>
              <p className="text-sm font-medium text-slate-700">{bmi.category}</p>
              <p className="text-xs text-slate-500">
                BMI is one clinical indicator used alongside waist metrics, labs, and lifestyle.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
