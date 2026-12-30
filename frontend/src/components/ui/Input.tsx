"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils/cn";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  passwordToggle?: boolean;
};

export function Input({
  label,
  error: suppliedError,
  className,
  id,
  passwordToggle,
  ...props
}: InputProps) {
  const [validation, setValidation] = useState("");
  const [visible, setVisible] = useState(false);
  const toggle = passwordToggle && props.type === "password";
  const toggleLabel = visible ? "Hide password" : "Show password";
  const error = suppliedError || validation;
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? inputId + "-error" : undefined}
          className={cn(
            "w-full rounded-lg border border-border bg-surface/50 px-4 py-2.5 text-foreground placeholder:text-muted shadow-sm transition-all focus:border-brand-500 focus:bg-surface focus:outline-none focus:ring-1 focus:ring-brand-500",
            error && "border-red-500/50 focus:border-red-500 focus:ring-red-500",
            toggle && "pr-12",
            className,
          )}
          {...props}
          type={toggle && visible ? "text" : props.type}
          onInvalid={(e) => {
            setValidation(e.currentTarget.validationMessage);
            props.onInvalid?.(e);
          }}
          onInput={(e) => {
            if (validation) setValidation(e.currentTarget.validationMessage);
            props.onInput?.(e);
          }}
        />
        {toggle && (
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            aria-controls={inputId}
            disabled={props.disabled}
            onClick={() => setVisible((current) => !current)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted transition-colors hover:text-foreground focus-visible:-outline-offset-4"
          >
            {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        )}
      </div>
      {error ? (
        <p role="alert" id={inputId + "-error"} className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
