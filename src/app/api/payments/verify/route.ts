import crypto from "crypto";
import { NextResponse } from "next/server";
import { EnrollmentStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePatient } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await requirePatient();
    const body = await request.json();

    const {
      paymentId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      isDemo,
    } = body as {
      paymentId?: string;
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
      isDemo?: boolean;
    };

    if (!paymentId || !razorpayOrderId) {
      return NextResponse.json({ error: "Missing payment verification details" }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { program: true },
    });

    if (!payment || payment.patientId !== user.id) {
      return NextResponse.json({ error: "Payment record not found" }, { status: 404 });
    }

    if (payment.razorpayOrderId !== razorpayOrderId) {
      return NextResponse.json({ error: "Order ID mismatch" }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keySecret && !isDemo) {
      if (!razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json({ error: "Missing Razorpay signature" }, { status: 400 });
      }
      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSignature !== razorpaySignature) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.FAILED },
        });
        return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
      }
    } else if (!razorpayOrderId.startsWith("order_demo_") && !keySecret) {
      return NextResponse.json({ error: "Invalid demo order" }, { status: 400 });
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + payment.program.durationWeeks * 7);

    const updated = await prisma.$transaction(async (tx) => {
      const paid = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.PAID,
          razorpayPaymentId: razorpayPaymentId || `pay_demo_${Date.now()}`,
          razorpaySignature: razorpaySignature || "demo_verified",
        },
      });

      if (payment.enrollmentId) {
        await tx.programEnrollment.update({
          where: { id: payment.enrollmentId },
          data: {
            status: EnrollmentStatus.ACTIVE,
            startDate,
            endDate,
          },
        });
      }

      return paid;
    });

    return NextResponse.json({
      message: "Payment verified and program activated!",
      payment: updated,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("POST /api/payments/verify error:", error);
    return NextResponse.json({ error: "Failed to verify payment" }, { status: 500 });
  }
}
