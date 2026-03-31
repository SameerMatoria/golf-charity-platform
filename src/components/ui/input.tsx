"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  /** Rendered inside the input container, to the left */
  startAdornment?: ReactNode;
  /** Rendered inside the input container, to the right */
  endAdornment?: ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      hint,
      id: externalId,
      startAdornment,
      endAdornment,
      disabled,
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const id = externalId ?? autoId;
    const hasError = Boolean(error);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={id}
            className={cn(
              "text-sm font-medium leading-none",
              hasError ? "text-red-600" : "text-gray-700"
            )}
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {startAdornment && (
            <span className="pointer-events-none absolute left-3 text-gray-400">
              {startAdornment}
            </span>
          )}

          <input
            ref={ref}
            id={id}
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={
              hasError ? `${id}-error` : hint ? `${id}-hint` : undefined
            }
            className={cn(
              "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm",
              "text-gray-900 placeholder:text-gray-400",
              "outline-none transition-all duration-150",
              // focus ring
              "focus:ring-2 focus:ring-offset-0",
              // default border + focus
              !hasError && [
                "border-gray-300",
                "hover:border-gray-400",
                "focus:border-emerald-600 focus:ring-emerald-600/20",
              ],
              // error state
              hasError && [
                "border-red-400",
                "focus:border-red-500 focus:ring-red-500/20",
              ],
              // disabled
              disabled && "cursor-not-allowed bg-gray-50 opacity-60",
              // adornment padding
              startAdornment && "pl-10",
              endAdornment && "pr-10",
              className
            )}
            {...props}
          />

          {endAdornment && (
            <span className="pointer-events-none absolute right-3 text-gray-400">
              {endAdornment}
            </span>
          )}
        </div>

        {hasError && (
          <p
            id={`${id}-error`}
            role="alert"
            className="text-xs font-medium text-red-600 leading-tight"
          >
            {error}
          </p>
        )}

        {!hasError && hint && (
          <p
            id={`${id}-hint`}
            className="text-xs text-gray-500 leading-tight"
          >
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
export { Input, type InputProps };
