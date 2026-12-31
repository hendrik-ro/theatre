// Shared native-<dialog> plumbing for popup components (RatePopup,
// ConfirmDialog): showModal on mount, and every exit path — Esc,
// Cancel, backdrop click — funneled through the close event to the
// latest onClose callback. Implemented once so the StrictMode and
// stale-closure bug classes are fixed in one place.
import { useEffect, useRef, type MouseEvent } from "react";

export function useDialog(onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Latest-ref: parents pass inline closures, and re-running the effect
  // on every render would call showModal on an already-open dialog.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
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

  // Backdrop clicks target the dialog element itself; content clicks
  // bubble with an inner target and are ignored.
  function onBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) {
      dialogRef.current?.close();
    }
  }

  function close() {
    dialogRef.current?.close();
  }

  return { dialogRef, onBackdropClick, close };
}
