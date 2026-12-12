"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { KeyRound, Loader2, Lock, Mail, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/providers";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const { toast } = useToast();

  // Password login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingPassword, setLoadingPassword] = useState(false);

  // OTP login state
  const [identifier, setIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoadingPassword(true);

    try {
      const result = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });

      if (result?.error) {
        setErrorMsg(result.error);
        toast({ title: "Sign in failed", description: result.error, variant: "error" });
        return;
      }

      toast({ title: "Welcome back!", variant: "success" });
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMsg("Something went wrong while signing in.");
    } finally {
      setLoadingPassword(false);
    }
  }

  async function handleRequestOtp() {
    setErrorMsg(null);
    if (!identifier.trim()) {
      setErrorMsg("Please enter your registered email or phone number.");
      return;
    }
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to send OTP.");
        return;
      }
      setOtpSent(true);
      setDevOtpHint(data.devOtp ?? null);
      toast({
        title: "OTP sent",
        description: data.devOtp
          ? `Phase 1 Demo OTP: ${data.devOtp}`
          : "Check your email or phone for the 6-digit code.",
        variant: "success",
      });
    } catch {
      setErrorMsg("Network error while requesting OTP.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleOtpLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setVerifyingOtp(true);

    try {
      const result = await signIn("otp", {
        identifier: identifier.trim(),
        code: otpCode.trim(),
        redirect: false,
      });

      if (result?.error) {
        setErrorMsg(result.error);
        toast({ title: "Verification failed", description: result.error, variant: "error" });
        return;
      }

      toast({ title: "Signed in successfully", variant: "success" });
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorMsg("Something went wrong while verifying OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  }

  function fillDemo(role: "patient" | "admin") {
    if (role === "admin") {
      setEmail("admin@primeclinic.com");
      setPassword("Admin@123");
    } else {
      setEmail("aarav.patel@example.com");
      setPassword("Patient@123");
    }
  }

  return (
    <Card className="border-slate-200/80 bg-white/95 shadow-xl backdrop-blur">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl text-[#132a5e]">Patient &amp; Staff Sign In</CardTitle>
        <CardDescription>
          Access your appointments, weight loss program, and clinic care team
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        <Tabs defaultValue="password" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="password">Email &amp; Password</TabsTrigger>
            <TabsTrigger value="otp">Phone / Email OTP</TabsTrigger>
          </TabsList>

          <TabsContent value="password">
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="login-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="login-password"
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loadingPassword}>
                {loadingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="otp">
            <form onSubmit={handleOtpLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="otp-identifier">Registered Email or Phone</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Smartphone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      id="otp-identifier"
                      type="text"
                      required
                      placeholder="Email or +9198..."
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRequestOtp}
                    disabled={sendingOtp}
                  >
                    {sendingOtp ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send OTP"}
                  </Button>
                </div>
              </div>

              {devOtpHint && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  Demo OTP Code: <span className="font-mono font-bold">{devOtpHint}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="otp-code">6-Digit OTP</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="Enter 6-digit code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="pl-9 tracking-widest"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={verifyingOtp || !otpSent}
              >
                {verifyingOtp && <Loader2 className="h-4 w-4 animate-spin" />}
                Verify &amp; Sign In
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="rounded-xl border border-sky-100 bg-sky-50/70 p-3 text-xs text-slate-600">
          <p className="mb-2 font-semibold text-slate-800">Quick Demo Fill (Seeded Accounts):</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => fillDemo("patient")}>
              Demo Patient
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => fillDemo("admin")}>
              Demo Clinic Staff
            </Button>
          </div>
        </div>

        <p className="text-center text-sm text-slate-600">
          New patient?{" "}
          <Link href="/register" className="font-semibold text-clinic-600 hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <Card className="p-8 text-center text-sm text-slate-500">Loading sign in...</Card>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
