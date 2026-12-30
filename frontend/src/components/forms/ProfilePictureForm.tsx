"use client";

import { ChangeEvent, useState, useRef, useEffect } from "react";
import { deleteProfilePicture, uploadProfilePicture } from "@/lib/api/users";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { getErrorMessage } from "@/lib/utils/errors";
import { useAuth } from "@/providers/AuthProvider";

export function ProfilePictureForm() {
  const { user, token, setUser } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [image, setImage] = useState<ImageBitmap>();
  const [crop, setCrop] = useState({ x: 50, y: 50, zoom: 100 });
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => () => image?.close(), [image]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !image) return;
    const side = (Math.min(image.width, image.height) * 100) / crop.zoom;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(
      image,
      ((image.width - side) * crop.x) / 100,
      ((image.height - side) * crop.y) / 100,
      side,
      side,
      0,
      0,
      512,
      512,
    );
  }, [image, crop]);

  if (!user || !token) {
    return null;
  }

  const userId = user.id;
  const accessToken = token;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setMessage(null);
    setIsUploading(true);

    event.target.value = "";
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error("Choose an image smaller than 12 MB.");
      const bitmap = await createImageBitmap(file);
      setCrop({ x: 50, y: 50, zoom: 100 });
      setImage(bitmap);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to preview this image."));
    } finally {
      setIsUploading(false);
    }
  }

  async function upload() {
    if (!canvas.current) return;
    setError(null);
    setIsUploading(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.current!.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!blob) throw new Error("Unable to crop this image.");
      const file = new File([blob], "profile.jpg", { type: "image/jpeg" });
      const updatedUser = await uploadProfilePicture(userId, file, accessToken);
      setUser(updatedUser);
      setImage(undefined);
      setMessage("Profile picture updated.");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to upload image"));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete() {
    setError(null);
    setMessage(null);
    setIsDeleting(true);

    try {
      const updatedUser = await deleteProfilePicture(userId, accessToken);
      setUser(updatedUser);
      setMessage("Profile picture removed.");
    } catch (err) {
      setError(getErrorMessage(err, "Unable to delete profile picture"));
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  return (
    <div data-unsaved={!!image} className="space-y-4">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {message ? <Alert variant="success">{message}</Alert> : null}

      <div className="flex items-center gap-4">
        <Avatar imagePath={user.image_path} username={user.username} size="lg" />
        <div className="min-w-0 space-y-2">
          <label className="inline-block max-w-full">
            <span className="sr-only">Upload profile picture</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isUploading}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border file:border-border file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-500 hover:file:bg-surface-hover hover:file:text-brand-400 file:transition-colors"
            />
          </label>
          {user.image_file && !image ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
            >
              Remove picture
            </Button>
          ) : null}
        </div>
      </div>

      {image && (
        <fieldset disabled={isUploading} className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <canvas
            ref={canvas}
            width={512}
            height={512}
            aria-label="Cropped picture preview"
            className="size-40 rounded-full"
          />
          <div className="grid gap-2">
            {(["zoom", "x", "y"] as const).map((key, i) => (
              <label key={key} className="grid text-sm">
                {["Zoom", "Horizontal position", "Vertical position"][i]}
                <input
                  type="range"
                  min={i ? 0 : 100}
                  max={i ? 100 : 300}
                  value={crop[key]}
                  onChange={(e) => setCrop({ ...crop, [key]: Number(e.target.value) })}
                />
              </label>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button onClick={upload} isLoading={isUploading}>
                Save picture
              </Button>
              <Button variant="ghost" onClick={() => setImage(undefined)}>
                Cancel
              </Button>
            </div>
          </div>
        </fieldset>
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Remove profile picture?"
        message="This will delete your current profile picture."
        confirmLabel="Remove"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
