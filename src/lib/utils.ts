
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Account, SummaryMetrics } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number) {
  const formatted = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  // The es-AR locale adds a space for negative values, e.g., "-$ 1.234,56".
  // This removes the space for a more compact display, e.g., "-$1.234,56".
  if (amount < 0) {
    return formatted.replace("-$ ", "-$");
  }
  return formatted;
}

// Helper to determine if a color is dark
export function isColorDark(color: string): boolean {
  if (color.startsWith('linear-gradient')) {
    // Extract the first color from the gradient
    const match = color.match(/#([0-9a-f]{3,6})/i);
    color = match ? match[0] : '#ffffff';
  }

  const hex = color.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}
