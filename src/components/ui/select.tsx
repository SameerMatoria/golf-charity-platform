"use client";

import {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  children: ReactNode;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      error,
      hint,
      id: externalId,
      disabled,
      placeholder,
      children,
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

        <div className="relative">
          <select
            ref={ref}
            id={id}
            disabled={disabled}
            aria-invalid={hasError || undefined}
            aria-describedby={
              hasError ? `${id}-error` : hint ? `${id}-hint` : undefined
            }
            className={cn(
              "w-full appearance-none rounded-lg border bg-white",
              "pl-3.5 pr-10 py-2.5 text-sm",
              "text-gray-900",
              "outline-none transition-all duration-150",
              "focus:ring-2 focus:ring-offset-0",
              !hasError && [
                "border-gray-300",
                "hover:border-gray-400",
                "focus:border-emerald-600 focus:ring-emerald-600/20",
              ],
              hasError && [
                "border-red-400",
                "focus:border-red-500 focus:ring-red-500/20",
              ],
              disabled && "cursor-not-allowed bg-gray-50 opacity-60",
              className
            )}
            defaultValue={placeholder ? "" : undefined}
            {...props}
          >
            {placeholder && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {children}
          </select>

          {/* Chevron indicator */}
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </span>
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

Select.displayName = "Select";
export { Select, type SelectProps };
