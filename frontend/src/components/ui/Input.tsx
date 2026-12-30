"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ label, error: suppliedError, className, id, ...props }: InputProps) {
  const [validation, setValidation] = useState("");
  const error = suppliedError || validation;
  const inputId = id ?? props.name;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? inputId + "-error" : undefined}
        className={cn(
          "w-full rounded-lg border border-border bg-surface/50 px-4 py-2.5 text-foreground placeholder:text-muted shadow-sm transition-all focus:border-brand-500 focus:bg-surface focus:outline-none focus:ring-1 focus:ring-brand-500",
          error && "border-red-500/50 focus:border-red-500 focus:ring-red-500",
          className,
        )}
        {...props}
        onInvalid={(e) => {
          setValidation(e.currentTarget.validationMessage);
          props.onInvalid?.(e);
        }}
        onInput={(e) => {
          if (validation) setValidation(e.currentTarget.validationMessage);
          props.onInput?.(e);
        }}
      />
      {error ? (
        <p role="alert" id={inputId + "-error"} className="text-sm text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
