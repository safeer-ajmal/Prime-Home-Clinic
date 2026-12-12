import { NextResponse } from "next/server";
import { EnrollmentStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await requirePatient();
    const body = await request.json();
    const programId = typeof body?.programId === "string" ? body.programId : "";

    if (!programId) {
      return NextResponse.json({ error: "Program ID is required" }, { status: 400 });
    }

    const program = await prisma.weightLossProgram.findFirst({
      where: {
        id: programId,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!program) {
      return NextResponse.json({ error: "Program not found or unavailable" }, { status: 404 });
    }

    const existingActive = await prisma.programEnrollment.findFirst({
      where: {
        patientId: user.id,
        programId: program.id,
        status: EnrollmentStatus.ACTIVE,
      },
    });

    if (existingActive) {
      return NextResponse.json(
        { error: "You are already enrolled in this program." },
        { status: 409 }
      );
    }

    const amountPaise = program.priceInr * 100;
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    let razorpayOrderId = `order_demo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let isDemoMode = true;

    if (keyId && keySecret) {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `hc_${user.id.slice(-8)}_${Date.now()}`,
          notes: {
            patientId: user.id,
            programId: program.id,
          },
        }),
      });

      if (!rzpRes.ok) {
        const errText = await rzpRes.text();
        console.error("Razorpay order creation failed:", errText);
        return NextResponse.json(
          { error: "Unable to initialize Razorpay payment order." },
          { status: 502 }
        );
      }

      const rzpOrder = await rzpRes.json();
      razorpayOrderId = rzpOrder.id;
      isDemoMode = false;
    }

    const result = await prisma.$transaction(async (tx) => {
      const enrollment = await tx.programEnrollment.create({
        data: {
          patientId: user.id,
          programId: program.id,
          status: EnrollmentStatus.PENDING_PAYMENT,
        },
      });

      const payment = await tx.payment.create({
        data: {
          patientId: user.id,
          programId: program.id,
          enrollmentId: enrollment.id,
          amountInr: program.priceInr,
          currency: "INR",
          provider: "RAZORPAY",
          razorpayOrderId,
          status: PaymentStatus.CREATED,
          metadata: {
            mode: isDemoMode ? "DEMO_PLACEHOLDER" : "RAZORPAY_LIVE",
          },
        },
      });

      return { enrollment, payment };
    });

    return NextResponse.json({
      paymentId: result.payment.id,
      enrollmentId: result.enrollment.id,
      razorpayOrderId,
      amountPaise,
      amountInr: program.priceInr,
      currency: "INR",
      programTitle: program.title,
      razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
      isDemoMode,
      prefill: {
        name: user.name,
        email: user.email,
        contact: user.phone || "",
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Please sign in to enroll." }, { status: 401 });
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Only patients can enroll in programs." }, { status: 403 });
    }
    console.error("POST /api/payments/create-order error:", error);
    return NextResponse.json({ error: "Failed to initiate checkout" }, { status: 500 });
  }
}
