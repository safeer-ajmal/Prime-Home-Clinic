import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid phone number (10-15 digits)")
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
});

export const otpRequestSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your registered email or phone number"),
});

export const patientProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,15}$/, "Enter a valid phone number (10-15 digits)")
    .optional()
    .or(z.literal("")),
  age: z.coerce.number().int().min(12, "Age must be at least 12").max(120).nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"]).nullable().optional(),
  heightCm: z.coerce.number().min(80, "Height must be at least 80 cm").max(260).nullable().optional(),
  currentWeightKg: z.coerce.number().min(25, "Weight must be at least 25 kg").max(350).nullable().optional(),
  targetWeightKg: z.coerce.number().min(25, "Target weight must be at least 25 kg").max(350).nullable().optional(),
  medicalHistory: z.string().max(2000).nullable().optional(),
  goals: z.string().max(1000).nullable().optional(),
});

export const appointmentCreateSchema = z.object({
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  timeSlotId: z.string().min(1, "Please select a time slot"),
  consultationType: z.enum([
    "GENERAL_CONSULTATION",
    "WEIGHT_LOSS_CONSULTATION",
    "FOLLOW_UP",
  ]),
  reason: z.string().trim().min(5, "Please describe the reason for your visit").max(1000),
});

export const appointmentAdminUpdateSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "RESCHEDULED", "COMPLETED", "CANCELLED"]),
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  timeSlotId: z.string().optional(),
  clinicNotes: z.string().max(1000).nullable().optional(),
  cancelReason: z.string().max(500).nullable().optional(),
});

export const weightLogCreateSchema = z.object({
  weightKg: z.coerce.number().min(25, "Enter a valid weight (25-350 kg)").max(350),
  recordedAt: z.string().optional(),
  note: z.string().trim().max(300).optional(),
});

export const programSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000),
  durationWeeks: z.coerce.number().int().min(1, "Duration must be at least 1 week").max(104),
  priceInr: z.coerce.number().int().min(0, "Price cannot be negative").max(500000),
  category: z.string().trim().min(2).max(60).default("Weight Loss"),
  features: z.array(z.string().trim().min(1)).min(1, "Add at least one program feature"),
  isActive: z.boolean().default(true),
});

export const messageCreateSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(2000),
  patientId: z.string().optional(),
});
