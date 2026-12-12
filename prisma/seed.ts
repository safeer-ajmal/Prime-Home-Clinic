import { PrismaClient, Role, Gender, ConsultationType, AppointmentStatus, EnrollmentStatus, PaymentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding PRIME Homoeopathic Health Care Clinics database...");

  const adminPasswordHash = await bcrypt.hash("Admin@123", 10);
  const patientPasswordHash = await bcrypt.hash("Patient@123", 10);

  // 1. Seed Admin / Clinic Staff user
  const admin = await prisma.user.upsert({
    where: { email: "admin@primeclinic.com" },
    update: {},
    create: {
      name: "Dr. Shahanaaz Ariff",
      email: "admin@primeclinic.com",
      phone: "+919800000001",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  // 2. Seed Sample Patients
  const patient1 = await prisma.user.upsert({
    where: { email: "aarav.patel@example.com" },
    update: {},
    create: {
      name: "Aarav Patel",
      email: "aarav.patel@example.com",
      phone: "+919811111111",
      passwordHash: patientPasswordHash,
      role: Role.PATIENT,
      patientProfile: {
        create: {
          age: 32,
          gender: Gender.MALE,
          heightCm: 175,
          currentWeightKg: 84.2,
          targetWeightKg: 74,
          medicalHistory: "Mild borderline hypertension; no known drug allergies.",
          goals: "Lose 10 kg sustainably over 12 weeks and improve daily energy levels.",
        },
      },
    },
  });

  const patient2 = await prisma.user.upsert({
    where: { email: "priya.nair@example.com" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "priya.nair@example.com",
      phone: "+919822222222",
      passwordHash: patientPasswordHash,
      role: Role.PATIENT,
      patientProfile: {
        create: {
          age: 29,
          gender: Gender.FEMALE,
          heightCm: 162,
          currentWeightKg: 71.5,
          targetWeightKg: 62,
          medicalHistory: "PCOS managed via lifestyle; vitamin D supplement daily.",
          goals: "Improve metabolic health, reduce sugar cravings, and reach 62 kg.",
        },
      },
    },
  });

  // 3. Seed Weight Loss Programs
  const programsData = [
    {
      title: "Metabolic Reset 8-Week Program",
      slug: "metabolic-reset-8-week",
      description:
        "A doctor-guided 8-week foundational weight management plan combining personalized home nutrition, habit coaching, and bi-weekly video check-ins.",
      durationWeeks: 8,
      priceInr: 4999,
      category: "Weight Loss",
      features: [
        "Initial 1-on-1 physician assessment",
        "Custom Indian & balanced home-meal nutrition plan",
        "4 bi-weekly follow-up consultations",
        "Direct clinic chat support during clinic hours",
      ],
      isActive: true,
    },
    {
      title: "Comprehensive Transformation 12-Week Program",
      slug: "comprehensive-transformation-12-week",
      description:
        "Our signature 12-week holistic weight loss & metabolic wellness program for sustainable fat loss, strength guidance, and lab-backed medical oversight.",
      durationWeeks: 12,
      priceInr: 7999,
      category: "Weight Loss",
      features: [
        "Comprehensive medical & lifestyle intake",
        "Weekly doctor & nutritionist check-ins",
        "Personalized calorie & macro targets",
        "Plateau-breaker reviews & lab interpretation",
        "Priority messaging with clinic staff",
      ],
      isActive: true,
    },
    {
      title: "PCOS & Hormonal Balance 12-Week Care",
      slug: "pcos-hormonal-balance-12-week",
      description:
        "Targeted clinical nutrition and weight management designed specifically for insulin resistance, PCOS, and thyroid-friendly fat loss.",
      durationWeeks: 12,
      priceInr: 8499,
      category: "Specialized Care",
      features: [
        "Hormone & insulin-sensitivity focused meal plans",
        "6 structured medical consultations",
        "Stress, sleep & cycle-synced guidance",
        "Continuous progress monitoring",
      ],
      isActive: true,
    },
    {
      title: "4-Week Healthy Kickstart",
      slug: "4-week-healthy-kickstart",
      description:
        "Ideal for patients beginning their wellness journey who want structured clinical guidance, portion control strategies, and accountability.",
      durationWeeks: 4,
      priceInr: 2499,
      category: "Starter",
      features: [
        "Baseline health consultation",
        "4-week structured meal & hydration blueprint",
        "2 progress check-in consultations",
      ],
      isActive: true,
    },
  ];

  const programs = [];
  for (const prog of programsData) {
    const upserted = await prisma.weightLossProgram.upsert({
      where: { slug: prog.slug },
      update: prog,
      create: prog,
    });
    programs.push(upserted);
  }

  // 4. Seed Time Slots (Clinic hours 09:00 AM to 06:00 PM)
  const slotsData = [
    { label: "09:00 AM - 09:30 AM", startTime: "09:00", endTime: "09:30", sortOrder: 1 },
    { label: "09:30 AM - 10:00 AM", startTime: "09:30", endTime: "10:00", sortOrder: 2 },
    { label: "10:00 AM - 10:30 AM", startTime: "10:00", endTime: "10:30", sortOrder: 3 },
    { label: "10:30 AM - 11:00 AM", startTime: "10:30", endTime: "11:00", sortOrder: 4 },
    { label: "11:30 AM - 12:00 PM", startTime: "11:30", endTime: "12:00", sortOrder: 5 },
    { label: "02:00 PM - 02:30 PM", startTime: "14:00", endTime: "14:30", sortOrder: 6 },
    { label: "03:00 PM - 03:30 PM", startTime: "15:00", endTime: "15:30", sortOrder: 7 },
    { label: "04:00 PM - 04:30 PM", startTime: "16:00", endTime: "16:30", sortOrder: 8 },
    { label: "05:00 PM - 05:30 PM", startTime: "17:00", endTime: "17:30", sortOrder: 9 },
  ];

  const timeSlots = [];
  for (const slot of slotsData) {
    const upserted = await prisma.timeSlot.upsert({
      where: { startTime: slot.startTime },
      update: slot,
      create: slot,
    });
    timeSlots.push(upserted);
  }

  // 5. Seed Sample Enrollment & Payment for patient1 (only if none exists yet)
  const existingEnrollment = await prisma.programEnrollment.findFirst({
    where: { patientId: patient1.id },
  });

  if (!existingEnrollment && programs[1]) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 14);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + programs[1].durationWeeks * 7);

    const enrollment = await prisma.programEnrollment.create({
      data: {
        patientId: patient1.id,
        programId: programs[1].id,
        status: EnrollmentStatus.ACTIVE,
        startDate,
        endDate,
      },
    });

    await prisma.payment.create({
      data: {
        patientId: patient1.id,
        programId: programs[1].id,
        enrollmentId: enrollment.id,
        amountInr: programs[1].priceInr,
        currency: "INR",
        provider: "RAZORPAY",
        razorpayOrderId: "order_seed_demo_001",
        razorpayPaymentId: "pay_seed_demo_001",
        status: PaymentStatus.PAID,
      },
    });
  }

  // 6. Seed Sample Weight Logs for patient1
  const existingLogs = await prisma.weightLog.count({
    where: { patientId: patient1.id },
  });

  if (existingLogs === 0) {
    const now = new Date();
    const entries = [
      { daysAgo: 28, weightKg: 87.4, note: "Initial baseline weigh-in" },
      { daysAgo: 21, weightKg: 86.5, note: "Week 1 check-in - cut sugary drinks" },
      { daysAgo: 14, weightKg: 85.8, note: "Started 12-week program" },
      { daysAgo: 7, weightKg: 84.9, note: "Consistent 30 min daily walk" },
      { daysAgo: 1, weightKg: 84.2, note: "Morning fasted weigh-in" },
    ];

    for (const entry of entries) {
      const date = new Date(now);
      date.setDate(date.getDate() - entry.daysAgo);
      await prisma.weightLog.create({
        data: {
          patientId: patient1.id,
          weightKg: entry.weightKg,
          recordedAt: date,
          note: entry.note,
        },
      });
    }
  }

  // 7. Seed Sample Appointments
  const existingAppointments = await prisma.appointment.count({
    where: { patientId: patient1.id },
  });

  if (existingAppointments === 0 && timeSlots.length >= 4) {
    const today = new Date();
    const todayDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

    const pastDate = new Date(todayDate);
    pastDate.setUTCDate(pastDate.getUTCDate() - 10);

    const upcomingDate = new Date(todayDate);
    upcomingDate.setUTCDate(upcomingDate.getUTCDate() + 2);

    await prisma.appointment.createMany({
      data: [
        {
          patientId: patient1.id,
          timeSlotId: timeSlots[1].id,
          appointmentDate: pastDate,
          consultationType: ConsultationType.WEIGHT_LOSS_CONSULTATION,
          reason: "Initial metabolic assessment and nutrition plan review.",
          status: AppointmentStatus.COMPLETED,
          clinicNotes: "Baseline labs reviewed. Recommended 1,900 kcal balanced plan.",
        },
        {
          patientId: patient1.id,
          timeSlotId: timeSlots[2].id,
          appointmentDate: upcomingDate,
          consultationType: ConsultationType.FOLLOW_UP,
          reason: "2-week weight loss progress check-in and meal adjustments.",
          status: AppointmentStatus.APPROVED,
          clinicNotes: "Please log your latest morning weight before the session.",
        },
        {
          patientId: patient2.id,
          timeSlotId: timeSlots[4].id,
          appointmentDate: todayDate,
          consultationType: ConsultationType.GENERAL_CONSULTATION,
          reason: "Consultation regarding PCOS weight management and energy fatigue.",
          status: AppointmentStatus.PENDING,
        },
      ],
    });
  }

  // 8. Seed Sample Messages
  const existingMessages = await prisma.message.count({
    where: { patientId: patient1.id },
  });

  if (existingMessages === 0) {
    await prisma.message.createMany({
      data: [
        {
          patientId: patient1.id,
          senderId: admin.id,
          senderRole: Role.ADMIN,
          content:
            "Welcome to Dr. Shahanaaz Ariff's PRIME Homoeopathic Health Care Clinics, Aarav! We've reviewed your intake profile. Feel free to message us here anytime with questions about your meal plan or upcoming check-ins.",
          isRead: true,
        },
        {
          patientId: patient1.id,
          senderId: patient1.id,
          senderRole: Role.PATIENT,
          content:
            "Thank you, Dr. Ariff! Quick question — can I swap evening roasted chana with sprouts on workout days?",
          isRead: true,
        },
        {
          patientId: patient1.id,
          senderId: admin.id,
          senderRole: Role.ADMIN,
          content:
            "Yes, absolutely! 1 cup of steamed moong sprouts with lemon and cucumber is a great high-protein swap on workout days.",
          isRead: false,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("Demo Admin:   admin@primeclinic.com / Admin@123");
  console.log("Demo Patient: aarav.patel@example.com / Patient@123");
  console.log("Demo Patient: priya.nair@example.com / Patient@123");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
