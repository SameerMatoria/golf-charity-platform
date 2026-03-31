"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: [
    "bg-gradient-to-r from-emerald-800 to-emerald-600",
    "text-white",
    "shadow-md shadow-emerald-900/20",
    "hover:from-emerald-700 hover:to-emerald-500",
    "hover:shadow-lg hover:shadow-emerald-900/30",
    "active:from-emerald-900 active:to-emerald-700",
    "focus-visible:ring-emerald-500/40",
  ].join(" "),
  secondary: [
    "border border-emerald-700/30",
    "text-emerald-700",
    "bg-transparent",
    "hover:bg-emerald-50",
    "hover:border-emerald-600/50",
    "active:bg-emerald-100",
    "focus-visible:ring-emerald-400/30",
  ].join(" "),
  ghost: [
    "text-gray-600",
    "bg-transparent",
    "hover:bg-gray-100",
    "hover:text-gray-900",
    "active:bg-gray-200",
    "focus-visible:ring-gray-400/30",
  ].join(" "),
  destructive: [
    "bg-gradient-to-r from-red-700 to-red-500",
    "text-white",
    "shadow-md shadow-red-900/15",
    "hover:from-red-600 hover:to-red-400",
    "hover:shadow-lg hover:shadow-red-900/20",
    "active:from-red-800 active:to-red-600",
    "focus-visible:ring-red-500/40",
  ].join(" "),
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "text-xs px-3 py-1.5 rounded-md gap-1.5",
  md: "text-sm px-5 py-2.5 rounded-lg gap-2",
  lg: "text-base px-7 py-3.5 rounded-xl gap-2.5",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={cn(
          // base
          "inline-flex items-center justify-center font-medium",
          "transition-all duration-200 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
          "select-none whitespace-nowrap",
          // variant + size
          variantStyles[variant],
          sizeStyles[size],
          // disabled state — applied last so it wins specificity
          isDisabled &&
            "pointer-events-none opacity-45 saturate-50 shadow-none",
          className
        )}
        {...props}
      >
        {loading && (
          <Loader2
            className={cn(
              "animate-spin",
              size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
            )}
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize };
