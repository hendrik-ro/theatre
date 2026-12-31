// Generic confirmation dialog on the native <dialog> element (built-in
// focus trap, Esc to close, ::backdrop styling). Same plumbing pattern
// as RatePopup: showModal on mount, and every exit path — Esc, Cancel,
// backdrop click — funnels through the close event back to the parent.
// The dialog stays open on a failed confirm so the error can be shown
// and retried; the parent closes it by unmounting after success.
import { useEffect, useRef } from "react";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  pendingLabel?: string;
  pending: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  pendingLabel,
  pending,
  error,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // Latest-ref for onClose: the parent passes an inline closure, and
  // re-running the dialog effect on every render would call showModal
  // on an already-open dialog.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // StrictMode re-runs effects on mount; showModal() on an
    // already-open dialog throws, so guard on the open state.
    if (!dialog.open) {
      dialog.showModal();
    }
    const handleClose = () => onCloseRef.current();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialogPanel confirmDialog"
      aria-label={title}
      onClick={(event) => {
        // Clicks on the backdrop target the dialog element itself.
        if (event.target === ref.current) {
          ref.current?.close();
        }
      }}
    >
      <h3>{title}</h3>
      <p className="confirmMessage">{message}</p>
      {error && <p className="authError">{error}</p>}
      <div className="confirmActions">
        <button
          type="button"
          disabled={pending}
          onClick={() => ref.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className="confirmDanger"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
