import { toast } from "sonner";

export const showToast = (message: string, variant: "default" | "warning" = "default") => {
  if (variant === "warning") {
    toast.warning(message);
    return;
  }
  toast(message);
};

/** Confirmation with a one-tap undo, for actions that remove something. */
export const showUndoToast = (message: string, onUndo: () => void) => {
  toast(message, { action: { label: "Undo", onClick: onUndo }, duration: 6000 });
};
