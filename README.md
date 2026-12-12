# Dr. Shahanaaz Ariff's PRIME Homoeopathic Health Care Clinics (Phase 1 MVP)

A modern, mobile-first full-stack web application for **Dr. Shahanaaz Ariff's PRIME Homoeopathic Health Care Clinics**, enabling patients to register, book consultations, enroll in doctor-guided weight loss programs, log weight progress, and message clinic staff securely.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling & Components:** Tailwind CSS + Radix UI primitives (shadcn/ui style) + Lucide Icons
- **Database & ORM:** PostgreSQL + Prisma ORM
- **Authentication & RBAC:** NextAuth.js (Credentials: Email + Password & Email/Phone + 6-digit OTP)
- **Payments:** Razorpay-ready checkout & HMAC-SHA256 verification flow (with built-in Phase 1 test mode when API keys are omitted)
- **Validation:** Zod
- **Deployment Target:** Vercel + Managed PostgreSQL (Neon / Supabase / Railway / RDS)

---

## Folder Structure

```text
homeclinic/
├── prisma/
│   ├── schema.prisma          # PostgreSQL schema (Users, Profiles, Programs, Appointments, WeightLogs, Messages, Payments)
│   └── seed.ts                # Demo admin, patients, programs, time slots, weight logs, appointments, and messages
├── src/
│   ├── app/
│   │   ├── (auth)/            # /login (Password + OTP) and /register
│   │   ├── (patient)/         # Protected patient portal: /dashboard, /profile, /appointments, /progress, /messages
│   │   ├── (admin)/           # Protected staff portal: /admin, /admin/patients, /admin/appointments, /admin/programs, /admin/messages
│   │   ├── programs/          # Weight loss programs catalog + Razorpay checkout modal
│   │   ├── api/               # REST API routes (auth, patient, programs, payments, slots, appointments, progress, messages, admin)
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx           # Public clinic landing page
│   ├── components/
│   │   ├── layout/            # Responsive AppShell (desktop sidebar + mobile bottom nav) & StatusBadge
│   │   ├── progress/          # SVG WeightChart with target goal line
│   │   ├── programs/          # ProgramsClient with Razorpay live/test checkout
│   │   ├── ui/                # Reusable UI primitives (Button, Card, Input, Dialog, Tabs, Switch, etc.)
│   │   └── providers.tsx      # NextAuth SessionProvider + Toast notification provider
│   ├── lib/
│   │   ├── auth.ts            # NextAuth options + requireAuth / requireAdmin / requirePatient helpers
│   │   ├── prisma.ts          # Singleton PrismaClient
│   │   ├── utils.ts           # Currency, date, BMI, slug helpers
│   │   └── validators.ts      # Shared Zod schemas
│   ├── types/
│   │   └── next-auth.d.ts     # Session & JWT role augmentation
│   └── middleware.ts          # Edge RBAC route protection
├── .env.example
├── package.json
└── vercel.json
```

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js** 18.18+ or 20+ (`node -v`)
- **PostgreSQL** database running locally or via cloud (Neon / Supabase)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and NextAuth secret:

```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/homeclinic?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-a-long-random-secret"

# Optional for Phase 1 (leave blank to use built-in Razorpay test checkout modal)
NEXT_PUBLIC_RAZORPAY_KEY_ID=""
RAZORPAY_KEY_ID=""
RAZORPAY_KEY_SECRET=""
```

### 4. Push Schema & Seed Sample Data
```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 5. Run the Development Server
```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Seeded Demo Accounts

| Role | Email | Phone (for OTP) | Password |
| :--- | :--- | :--- | :--- |
| **Clinic Admin** | `admin@primeclinic.com` | `+919800000001` | `Admin@123` |
| **Patient 1** | `aarav.patel@example.com` | `+919811111111` | `Patient@123` |
| **Patient 2** | `priya.nair@example.com` | `+919822222222` | `Patient@123` |

> **OTP Testing Note:** In development (`NODE_ENV !== "production"`), requesting an OTP logs the 6-digit code in the server terminal and displays a demo hint banner on the login card. For production, connect `/api/auth/otp/request` to an SMS/Email provider (e.g., Twilio, MSG91, or Resend).

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in **Vercel**.
3. Add environment variables (`DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, and optionally Razorpay keys).
4. `vercel.json` is preconfigured with `"buildCommand": "prisma generate && next build"`.
5. After deployment, run `npx prisma db push` and `npx tsx prisma/seed.ts` against your production database to initialize tables and clinic time slots.
