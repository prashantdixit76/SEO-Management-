import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Field } from "../workspace/shared";
import { ownerSupabaseService } from "./supabase-service";

export function JoinRequestForm({ onClose }: { onClose: () => void }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    setBusy(true);
    try {
      await ownerSupabaseService.submitRequest(
        String(f.get("name")),
        String(f.get("email")),
        String(f.get("notes") || ""),
      );
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="modal-content">
        <DialogTitle>{done ? "Request submitted" : "Request access to NWP"}</DialogTitle>
        <DialogDescription>
          {done
            ? "Your access request has been submitted and is pending owner approval. Once approved, you will receive an invitation email to set your password."
            : "The platform owner reviews every registration request before granting workspace access."}
        </DialogDescription>
        {done ? (
          <Button onClick={onClose}>Back to login</Button>
        ) : (
          <form onSubmit={submit}>
            <Field label="Full Name">
              <input className="field-input" name="name" required maxLength={100} />
            </Field>
            <Field label="Email Address">
              <input className="field-input" name="email" type="email" required />
            </Field>
            <Field label="Additional Information">
              <textarea className="field-input" name="notes" rows={3} maxLength={1000} />
            </Field>
            {error && (
              <p className="error-text mt-3" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <Button type="submit" disabled={busy}>
                {busy && <LoaderCircle className="animate-spin" />}
                {busy ? "Submitting…" : "Submit request"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
