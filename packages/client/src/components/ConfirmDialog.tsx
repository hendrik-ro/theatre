// Generic confirmation dialog on the native <dialog> element (built-in
// focus trap, Esc to close, ::backdrop styling). Dialog plumbing comes
// from the shared useDialog hook; this component is content + buttons
// only. The dialog stays open on a failed confirm so the error can be
// shown and retried; the parent closes it by unmounting after success.
import { useDialog } from "../hooks/useDialog";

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
  const { dialogRef, onBackdropClick, close } = useDialog(onClose);

  return (
    <dialog
      ref={dialogRef}
      className="dialogPanel confirmDialog"
      aria-label={title}
      onClick={onBackdropClick}
    >
      <h3>{title}</h3>
      <p className="confirmMessage">{message}</p>
      {error && <p className="authError">{error}</p>}
      <div className="confirmActions">
        <button type="button" disabled={pending} onClick={close}>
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
