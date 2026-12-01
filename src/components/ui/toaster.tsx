"use client";

import { Toaster as SonnerToaster } from "sonner";

export const Toaster = () => (
  <SonnerToaster
    position="bottom-center"
    theme="dark"
    offset={24}
    mobileOffset={{ bottom: "calc(var(--tabbar-h) + var(--safe-bottom) + 12px)" }}
    toastOptions={{
      style: {
        background: "var(--surface-2)",
        color: "var(--text-1)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        fontFamily: "var(--font-sans)",
        fontSize: "var(--text-md)",
        boxShadow: "var(--shadow-2)",
      },
    }}
  />
);
