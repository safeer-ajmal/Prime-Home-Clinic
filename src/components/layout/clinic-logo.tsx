import Image from "next/image";
import { cn } from "@/lib/utils";

interface ClinicLogoProps {
  size?: "sm" | "md" | "lg" | "hero";
  className?: string;
}

const SIZE_MAP = {
  sm: { px: 42, cls: "h-10 w-10" },
  md: { px: 56, cls: "h-14 w-14" },
  lg: { px: 96, cls: "h-24 w-24" },
  hero: { px: 192, cls: "h-40 w-40 sm:h-48 sm:w-48" },
};

export function ClinicLogo({ size = "md", className }: ClinicLogoProps) {
  const { px, cls } = SIZE_MAP[size];

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#cbe2a3] ring-2 ring-emerald-200/80 shadow-md transition-transform duration-200",
        cls,
        className
      )}
    >
      <Image
        src="/images/clinic-logo.png"
        alt="Dr. Shahanaaz Ariff's PRIME Homoeopathic Health Care Clinics"
        width={px}
        height={px}
        priority
        className="h-full w-full object-cover"
      />
    </div>
  );
}
