import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------
   Spinner
   A purpose-built SVG spinner. The emerald ring color matches the
   brand palette; the track is intentionally faint so it recedes on
   both light and dark containers.
--------------------------------------------------------------- */

type SpinnerSize = "sm" | "md" | "lg";

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
}

const spinnerDimensions: Record<SpinnerSize, string> = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-10 w-10",
};

function Spinner({ size = "md", className }: SpinnerProps) {
  return (
    <svg
      className={cn("animate-spin", spinnerDimensions[size], className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      {/* Track */}
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-[0.12]"
      />
      {/* Active arc */}
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="text-emerald-600"
      />
    </svg>
  );
}

/* ---------------------------------------------------------------
   Skeleton
   Rectangular shimmer placeholder. Width / height are controlled
   through className. The pulse uses a deliberate slow cadence so
   it reads as "content incoming" rather than glitchy.
--------------------------------------------------------------- */

interface SkeletonProps {
  className?: string;
  /** Render as a circle (e.g. avatar placeholder) */
  circle?: boolean;
}

function Skeleton({ className, circle = false }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200",
        "bg-[length:200%_100%]",
        circle ? "rounded-full" : "rounded-lg",
        // sensible defaults when no size is provided
        !className?.includes("h-") && "h-4",
        !className?.includes("w-") && "w-full",
        className
      )}
    />
  );
}

/* ---------------------------------------------------------------
   SkeletonCard
   Pre-composed placeholder that mirrors common Card layouts so
   callers don't have to think about it every time.
--------------------------------------------------------------- */

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-gray-200/60 bg-white p-6 space-y-4",
        className
      )}
    >
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <div className="flex gap-3 pt-2">
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  );
}

export {
  Spinner,
  Skeleton,
  SkeletonCard,
  type SpinnerProps,
  type SkeletonProps,
};
