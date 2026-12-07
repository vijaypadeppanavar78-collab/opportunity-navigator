import * as React from "react";
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type AlertTone = "info" | "success" | "warning" | "danger";

const toneStyles: Record<AlertTone, string> = {
  info: "bg-info-bg border-info/30 text-info",
  success: "bg-success-bg border-success/30 text-success",
  warning: "bg-warning-bg border-warning/30 text-warning",
  danger: "bg-danger-bg border-danger/30 text-danger",
};

const toneIcons: Record<AlertTone, React.ComponentType<{ className?: string }>> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
  ...props
}: AlertProps) {
  const Icon = toneIcons[tone];

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-card border p-4 text-[14px] leading-[1.45]",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-text">{children}</div>
      </div>
    </div>
  );
}
