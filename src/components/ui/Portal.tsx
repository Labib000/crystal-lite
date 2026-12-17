"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

// Overlays go straight into <body>. The page content animates with a transform,
// and a transformed parent makes `position: fixed` stick to it instead of the screen.
export function Portal({ children }: { children: ReactNode }) {
  return createPortal(children, document.body);
}
