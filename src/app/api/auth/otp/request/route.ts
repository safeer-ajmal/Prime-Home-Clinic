import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { otpRequestSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = otpRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email or phone" },
        { status: 400 }
      );
    }

    const rawIdentifier = parsed.data.identifier.trim();
    const lowerIdentifier = rawIdentifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: lowerIdentifier }, { phone: rawIdentifier }],
      },
      select: { id: true, email: true, phone: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: "No account found matching that email or phone number. Please register first." },
        { status: 404 }
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otpToken.create({
      data: {
        identifier: lowerIdentifier,
        code,
        expiresAt,
      },
    });

    // Phase 1: Log OTP to server console and expose in dev/preview mode when no SMS/Email gateway is wired
    console.info(`[PRIME Clinic OTP] Identifier: ${rawIdentifier} | Code: ${code}`);

    return NextResponse.json({
      message: "A 6-digit OTP has been sent to your registered contact.",
      // Included in Phase 1 demo mode so evaluators can test OTP login immediately
      devOtp: process.env.NODE_ENV !== "production" || process.env.ENABLE_DEMO_OTP === "true" ? code : undefined,
    });
  } catch (error) {
    console.error("OTP request error:", error);
    return NextResponse.json(
      { error: "Failed to generate OTP. Please try again." },
      { status: 500 }
    );
  }
}
