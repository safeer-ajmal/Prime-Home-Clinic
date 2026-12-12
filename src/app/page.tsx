import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  HeartPulse,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ClinicLogo } from "@/components/layout/clinic-logo";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();

  let programs: Array<{
    id: string;
    title: string;
    description: string;
    durationWeeks: number;
    priceInr: number;
    category: string;
    features: string[];
  }> = [];

  try {
    programs = await prisma.weightLossProgram.findMany({
      where: { isActive: true, deletedAt: null },
      orderBy: { priceInr: "asc" },
      take: 3,
    });
  } catch {
    programs = [];
  }

  const dashboardHref = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
          <Link
            href="/"
            aria-label="Clinic Home"
            className="flex items-center transition-transform hover:scale-[1.03]"
          >
            <ClinicLogo size="md" className="h-12 w-12 sm:h-14 sm:w-14" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <Link href="#services" className="transition-colors hover:text-[#132a5e]">
              Services
            </Link>
            <Link href="/programs" className="transition-colors hover:text-[#132a5e]">
              Weight Loss Programs
            </Link>
            <Link href="#how-it-works" className="transition-colors hover:text-[#132a5e]">
              How It Works
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Button asChild size="sm" className="bg-[#132a5e] hover:bg-[#0f214b]">
                <Link href={dashboardHref}>
                  Go to Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm" className="bg-[#132a5e] hover:bg-[#0f214b]">
                  <Link href="/register">Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-50/75 via-white to-sky-50/85 py-14 sm:py-20">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#cbe2a3]/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-200/35 blur-3xl" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Badge className="gap-1.5 border-emerald-200 bg-emerald-50/90 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Holistic Weight Loss &amp; Homoeopathic Consultations
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#132a5e] sm:text-5xl sm:leading-[1.12]">
              Gentle, Root-Cause Care &amp;{" "}
              <span className="bg-gradient-to-r from-clinic-600 to-wellness-600 bg-clip-text text-transparent">
                Sustainable Weight Loss.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Book online or in-clinic consultations, join structured doctor-guided weight loss
              programs, track weekly milestones, and connect directly with your care team from home.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-[#132a5e] shadow-md hover:bg-[#0f214b]">
                <Link href={user ? dashboardHref : "/register"}>
                  {user ? "Open My Dashboard" : "Book Your Consultation"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-slate-300 bg-white/80">
                <Link href="/programs">Explore Weight Loss Programs</Link>
              </Button>
            </div>
          </div>

          {/* Right showcase featuring the Clinic Emblem + 4 care pillars */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-col items-center rounded-3xl border border-emerald-100/90 bg-white/85 p-6 text-center shadow-lg backdrop-blur-sm">
              <ClinicLogo size="hero" className="ring-4 ring-emerald-100 shadow-lg" />
              <p className="mt-4 text-xs font-medium uppercase tracking-widest text-slate-500">
                Personalized Care • Natural Healing • Measurable Results
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Card className="border-sky-100 bg-white/90 shadow-sm transition-shadow hover:shadow-md">
                <CardHeader className="p-4">
                  <CalendarCheck className="h-6 w-6 text-clinic-600" />
                  <CardTitle className="mt-2 text-sm text-[#132a5e]">Easy Booking</CardTitle>
                  <CardDescription className="text-xs">
                    Pick slots for general or weight consultations.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card className="border-emerald-100 bg-white/90 shadow-sm transition-shadow hover:shadow-md">
                <CardHeader className="p-4">
                  <Activity className="h-6 w-6 text-wellness-600" />
                  <CardTitle className="mt-2 text-sm text-[#132a5e]">Progress Charts</CardTitle>
                  <CardDescription className="text-xs">
                    Track BMI, weight logs, and goal milestones.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="border-t bg-slate-50/60 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-bold text-[#132a5e] sm:text-3xl">
              Care Built Around Sustainable Results
            </h2>
            <p className="mt-2 text-slate-600">
              Combining classical homoeopathic clinical care with practical metabolic &amp; lifestyle
              support tailored to your body.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card className="border-slate-200/80 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-clinic-600">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <CardTitle className="mt-3 text-[#132a5e]">Homoeopathic Consultations</CardTitle>
                <CardDescription>
                  Individualized case-taking for chronic wellness, hormonal balance, immunity, and
                  preventive health.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-slate-200/80 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-wellness-600">
                  <HeartPulse className="h-6 w-6" />
                </div>
                <CardTitle className="mt-3 text-[#132a5e]">Medical Weight Management</CardTitle>
                <CardDescription>
                  Structured 4-to-12 week plans addressing PCOS, thyroid, metabolism, and realistic
                  home nutrition.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card className="border-slate-200/80 transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <MessageSquareHeart className="h-6 w-6" />
                </div>
                <CardTitle className="mt-3 text-[#132a5e]">Direct Clinic Follow-Up</CardTitle>
                <CardDescription>
                  Share weight logs effortlessly and message clinic doctors directly between visits.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Programs Preview */}
      {programs.length > 0 && (
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold text-[#132a5e] sm:text-3xl">
                  Structured Weight Loss Programs
                </h2>
                <p className="mt-1 text-slate-600">
                  Transparent plans with physician consultations and ongoing care included.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/programs">View All Programs</Link>
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {programs.map((program) => (
                <Card
                  key={program.id}
                  className="flex flex-col justify-between border-slate-200/80 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Badge variant="success">{program.durationWeeks} Weeks</Badge>
                        <span className="text-lg font-bold text-[#132a5e]">
                          {formatCurrency(program.priceInr)}
                        </span>
                      </div>
                      <CardTitle className="mt-3 text-[#132a5e]">{program.title}</CardTitle>
                      <CardDescription>{program.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-2 text-sm text-slate-600">
                        {program.features.slice(0, 3).map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-wellness-600" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </div>
                  <CardFooter>
                    <Button asChild className="w-full bg-[#132a5e] hover:bg-[#0f214b]">
                      <Link href="/programs">
                        <Sparkles className="h-4 w-4" />
                        Select Program
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How it Works */}
      <section id="how-it-works" className="border-t bg-gradient-to-b from-slate-50/70 to-emerald-50/30 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="mb-8 text-center text-2xl font-bold text-[#132a5e] sm:text-3xl">
            How Your Care Journey Works
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Create Your Profile",
                desc: "Register in under a minute and share your current weight, goals, and medical history.",
              },
              {
                step: "2",
                title: "Book or Join a Program",
                desc: "Schedule a consultation slot or enroll in a structured 4-to-12 week program.",
              },
              {
                step: "3",
                title: "Track & Stay Connected",
                desc: "Log your weight entries, monitor trends, and message clinic staff anytime.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#132a5e] text-sm font-bold text-white">
                  {item.step}
                </div>
                <h3 className="font-semibold text-[#132a5e]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center text-sm text-slate-500 sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-3">
            <ClinicLogo size="sm" />
            <span className="text-xs text-slate-500">
              Personalized Weight Loss &amp; Homoeopathic Health Care
            </span>
          </div>
          <p className="text-xs">© {new Date().getFullYear()} All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
