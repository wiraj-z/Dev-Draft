"use client";

import { FormEvent, useState } from "react";
import { changePassword } from "@/lib/api/auth";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getErrorMessage } from "@/lib/utils/errors";
import { useAuth } from "@/providers/AuthProvider";

export function ChangePasswordForm() {
  const [visible, setVisible] = useState(false);
  const { token } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!token) {
    return null;
  }

  const accessToken = token;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await changePassword(
        { current_password: currentPassword, new_password: newPassword },
        accessToken,
      );
      setMessage(response.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to change password"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form
      data-unsaved={!!(currentPassword || newPassword || confirmPassword)}
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {error ? <Alert variant="error">{error}</Alert> : null}
      {message ? <Alert variant="success">{message}</Alert> : null}

      <Input
        label="Current password"
        name="current_password"
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        required
        value={currentPassword}
        onChange={(event) => setCurrentPassword(event.target.value)}
      />

      <Input
        label="New password"
        name="new_password"
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        required
        minLength={8}
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
      />

      <Input
        label="Confirm new password"
        name="confirm_password"
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        required
        minLength={8}
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
      />

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />{" "}
        Show passwords
      </label>
      <p className="text-sm text-muted" role="status">
        {newPassword.length < 8
          ? "Use at least 8 characters."
          : newPassword.length < 15
            ? "Meets minimum length. A longer passphrase is stronger."
            : "Good length. Use a unique passphrase."}
        {confirmPassword && confirmPassword !== newPassword && " Passwords don’t match."}
      </p>
      <Button type="submit" isLoading={isLoading}>
        Update password
      </Button>
    </form>
  );
}
