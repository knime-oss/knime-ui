import type { ToastServiceProvider } from "@knime/product-features/toasts";

export const removeAllToastsByIds = (
  $toast: ToastServiceProvider,
  toastIds: Set<string>,
) => {
  toastIds.forEach((toastId: string) => {
    $toast.remove(toastId);
  });
};
