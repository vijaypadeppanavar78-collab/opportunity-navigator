import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError = false, ...props }, ref) => {
    return (
      <input
        ref={ref}
        aria-invalid={hasError || undefined}
        className={cn(
          "min-h-[44px] w-full rounded-control border bg-surface px-3.5 py-2 text-[16px] text-text placeholder:text-text-subtle transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70",
          hasError ? "border-danger focus-visible:ring-danger" : "border-border",
          className
        )}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(({ className, hasError = false, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        "min-h-[44px] w-full rounded-control border bg-surface px-3.5 py-2 text-[16px] text-text transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-70",
        hasError ? "border-danger focus-visible:ring-danger" : "border-border",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

Select.displayName = "Select";
