"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Activity,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ClinicLogo } from "@/components/layout/clinic-logo";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PATIENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/programs", label: "Programs", icon: Sparkles },
  { href: "/progress", label: "Progress", icon: Activity },
  { href: "/messages", label: "Messages", icon: MessageSquare },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/admin/patients", label: "Patients", icon: Users },
  { href: "/admin/programs", label: "Programs", icon: Sparkles },
  { href: "/admin/messages", label: "Messages", icon: MessageSquare },
];

export function AppShell({
  children,
  mode = "patient",
}: {
  children: React.ReactNode;
  mode?: "patient" | "admin";
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = mode === "admin" ? ADMIN_NAV : PATIENT_NAV;
  const mobileBottomItems = navItems.slice(0, 5);

  const isActive = (href: string) => {
    if (href === "/admin" || href === "/dashboard") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const homeHref = mode === "admin" ? "/admin" : "/dashboard";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50/30 to-emerald-50/30">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/95 backdrop-blur lg:flex">
        <div className="flex flex-col items-center gap-2.5 border-b border-slate-100 bg-gradient-to-b from-emerald-50/50 to-white px-5 py-5">
          <Link href={homeHref} aria-label="Clinic Home" className="hover:scale-[1.03] transition-transform">
            <ClinicLogo size="md" className="h-16 w-16 shadow-md" />
          </Link>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
              mode === "admin"
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
                : "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70"
            )}
          >
            {mode === "admin" && <ShieldCheck className="h-3 w-3" />}
            {mode === "admin" ? "Clinic Staff Portal" : "Patient Care Portal"}
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-sky-50 to-emerald-50/70 text-[#132a5e] shadow-sm ring-1 ring-sky-200/60"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-clinic-600" : "text-slate-400")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          {session?.user && (
            <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-slate-50/90 px-3 py-2.5 ring-1 ring-slate-200/60">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#132a5e] text-xs font-bold text-white">
                {session.user.name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{session.user.name}</p>
                <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                  {mode === "admin" && <ShieldCheck className="h-3 w-3 text-wellness-600" />}
                  {session.user.email}
                </p>
              </div>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start text-slate-600 hover:text-slate-900"
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href={homeHref} className="flex items-center gap-2.5" aria-label="Clinic Home">
          <ClinicLogo size="sm" className="h-11 w-11" />
          {mode === "admin" && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              STAFF
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Slide-down Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-16 z-20 border-b bg-white/95 p-4 shadow-xl backdrop-blur lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                    active ? "bg-sky-50 text-[#132a5e]" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 border-t pt-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-slate-600"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-4 w-4" />
              Sign out ({session?.user?.name})
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="pb-20 lg:pl-64 lg:pb-8">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t bg-white/95 px-2 backdrop-blur lg:hidden">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium",
                active ? "text-[#132a5e]" : "text-slate-500"
              )}
            >
              <Icon className={cn("h-5 w-5", active ? "text-clinic-600" : "text-slate-400")} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
