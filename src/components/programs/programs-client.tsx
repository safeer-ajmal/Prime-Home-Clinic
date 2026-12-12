"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/providers";
import { formatCurrency } from "@/lib/utils";

export interface ProgramView {
  id: string;
  title: string;
  description: string;
  durationWeeks: number;
  priceInr: number;
  category: string;
  features: string[];
}

interface EnrollmentView {
  id: string;
  programId: string;
  status: string;
}

interface DemoCheckoutState {
  paymentId: string;
  razorpayOrderId: string;
  amountInr: number;
  programTitle: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function ProgramsClient({
  programs,
  enrollments,
  isSignedIn,
  userRole,
}: {
  programs: ProgramView[];
  enrollments: EnrollmentView[];
  isSignedIn: boolean;
  userRole?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [demoOrder, setDemoOrder] = useState<DemoCheckoutState | null>(null);
  const [verifying, setVerifying] = useState(false);

  const activeProgramIds = new Set(
    enrollments.filter((e) => e.status === "ACTIVE").map((e) => e.programId)
  );

  async function loadRazorpayScript(): Promise<boolean> {
    if (window.Razorpay) return true;
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function verifyPayment(payload: {
    paymentId: string;
    razorpayOrderId: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    isDemo: boolean;
  }) {
    setVerifying(true);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: data.error || "Payment verification failed", variant: "error" });
        return;
      }
      setDemoOrder(null);
      toast({
        title: "Program activated!",
        description: "Welcome aboard. You can view your program on your dashboard.",
        variant: "success",
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast({ title: "Network error during verification", variant: "error" });
    } finally {
      setVerifying(false);
    }
  }

  async function handleEnroll(programId: string) {
    setProcessingId(programId);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId }),
      });
      const order = await res.json();
      if (!res.ok) {
        toast({ title: order.error || "Unable to start checkout", variant: "error" });
        return;
      }

      if (!order.isDemoMode && order.razorpayKeyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          toast({ title: "Unable to load Razorpay SDK", variant: "error" });
          return;
        }
        const rzp = new window.Razorpay({
          key: order.razorpayKeyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: "PRIME Homoeopathic Clinics",
          description: order.programTitle,
          order_id: order.razorpayOrderId,
          prefill: order.prefill,
          theme: { color: "#0284c7" },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            await verifyPayment({
              paymentId: order.paymentId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              isDemo: false,
            });
          },
        });
        rzp.open();
      } else {
        setDemoOrder({
          paymentId: order.paymentId,
          razorpayOrderId: order.razorpayOrderId,
          amountInr: order.amountInr,
          programTitle: order.programTitle,
        });
      }
    } catch {
      toast({ title: "Checkout error", variant: "error" });
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        {programs.map((program) => {
          const isEnrolled = activeProgramIds.has(program.id);
          return (
            <Card key={program.id} className="flex flex-col justify-between">
              <div>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="success">{program.durationWeeks} Weeks</Badge>
                    <Badge variant="neutral">{program.category}</Badge>
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-3">
                    <CardTitle className="text-xl">{program.title}</CardTitle>
                    <span className="shrink-0 text-xl font-bold text-clinic-700">
                      {formatCurrency(program.priceInr)}
                    </span>
                  </div>
                  <CardDescription className="pt-1 leading-relaxed">
                    {program.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {program.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-wellness-600" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>
              <CardFooter className="pt-2">
                {!isSignedIn ? (
                  <Button asChild className="w-full">
                    <Link href="/login?callbackUrl=/programs">Sign in to Enroll</Link>
                  </Button>
                ) : userRole === "ADMIN" ? (
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/admin/programs">Manage in Admin Portal</Link>
                  </Button>
                ) : isEnrolled ? (
                  <Button variant="secondary" disabled className="w-full">
                    <Sparkles className="h-4 w-4" />
                    Currently Enrolled
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    disabled={processingId === program.id}
                    onClick={() => handleEnroll(program.id)}
                  >
                    {processingId === program.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Join Program ({formatCurrency(program.priceInr)})
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Razorpay Placeholder Checkout Modal */}
      <Dialog open={!!demoOrder} onOpenChange={(open) => !open && setDemoOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-clinic-600" />
              Razorpay Checkout (Phase 1 Test Mode)
            </DialogTitle>
            <DialogDescription>
              Razorpay API keys are not set in `.env`, so you can complete this enrollment using the
              built-in test payment flow.
            </DialogDescription>
          </DialogHeader>

          {demoOrder && (
            <div className="space-y-4">
              <div className="rounded-xl border bg-slate-50 p-4 text-sm">
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Program</span>
                  <span className="font-semibold text-slate-900">{demoOrder.programTitle}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Order Reference</span>
                  <span className="font-mono text-xs text-slate-700">{demoOrder.razorpayOrderId}</span>
                </div>
                <div className="mt-2 flex justify-between border-t pt-2 text-base font-bold">
                  <span>Total Payable</span>
                  <span className="text-clinic-700">{formatCurrency(demoOrder.amountInr)}</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button variant="outline" onClick={() => setDemoOrder(null)} disabled={verifying}>
                  Cancel
                </Button>
                <Button
                  variant="wellness"
                  disabled={verifying}
                  onClick={() =>
                    verifyPayment({
                      paymentId: demoOrder.paymentId,
                      razorpayOrderId: demoOrder.razorpayOrderId,
                      isDemo: true,
                    })
                  }
                >
                  {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
                  Simulate Successful Payment
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
