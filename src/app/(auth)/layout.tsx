import Link from "next/link";
import { ClinicLogo } from "@/components/layout/clinic-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-emerald-50/70 via-white to-sky-50/80 px-4 py-8 sm:py-12">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-200/30 blur-3xl" />
      <div className="relative mx-auto mb-6 flex max-w-md flex-col items-center justify-center gap-2">
        <Link href="/" aria-label="Return to clinic home" className="hover:scale-105 transition-transform">
          <ClinicLogo size="lg" className="h-24 w-24 shadow-lg ring-4 ring-white" />
        </Link>
      </div>
      <div className="relative mx-auto max-w-md">{children}</div>
    </div>
  );
}
