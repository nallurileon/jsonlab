import { AlertCircle, CheckCircle2, Circle } from "lucide-react";

export type StatusTone = "neutral" | "success" | "error";

type StatusBarProps = {
  tone: StatusTone;
  message: string;
};

export function StatusBar({ tone, message }: StatusBarProps) {
  const Icon = tone === "success" ? CheckCircle2 : tone === "error" ? AlertCircle : Circle;

  return (
    <div className="status-bar" data-tone={tone} role="status" aria-live="polite">
      <Icon aria-hidden="true" size={15} fill={tone === "neutral" ? "currentColor" : "none"} />
      <span>{message}</span>
    </div>
  );
}
