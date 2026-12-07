import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-900 text-white hover:bg-brand-700 active:bg-brand-900 disabled:bg-brand-900/50",
  secondary:
    "bg-surface text-brand-900 border border-border hover:bg-surface-muted active:bg-surface-muted disabled:opacity-60",
  ghost:
    "bg-transparent text-brand-900 hover:bg-surface-muted active:bg-surface-muted disabled:opacity-60",
  destructive:
    "bg-danger text-white hover:bg-danger/90 active:bg-danger disabled:opacity-60",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-[44px] px-4 py-2 text-[14px] rounded-control",
  lg: "min-h-[48px] px-5 py-2.5 text-[14px] rounded-cta",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-semibold leading-[1.2] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
