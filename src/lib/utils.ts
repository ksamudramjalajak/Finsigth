import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { CurrencyCode } from "@/types";

export const SUPPORTED_CURRENCIES: {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  country: string;
  label: string;
}[] = [
  {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
    country: "India",
    label: "India (INR ₹)",
  },
  {
    code: "USD",
    symbol: "$",
    locale: "en-US",
    country: "United States",
    label: "USA (USD $)",
  },
  {
    code: "GBP",
    symbol: "£",
    locale: "en-GB",
    country: "United Kingdom",
    label: "UK (GBP £)",
  },
];

export function getCurrencyInfo(currency: CurrencyCode = "INR") {
  return (
    SUPPORTED_CURRENCIES.find((c) => c.code === currency) ??
    SUPPORTED_CURRENCIES[0]
  );
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = "INR"
): string {
  const info = getCurrencyInfo(currency);
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: info.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(dateInput: string | Date): {
  dateDay: string;
  dateTime: string;
  dateOnly: string;
} {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return {
    dateDay: date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    dateTime: date.toLocaleString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    dateOnly: date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  };
}

export function getCategoryColor(category: string): {
  bg: string;
  text: string;
  border: string;
  dot: string;
  hex: string;
} {
  const normalized = category.toLowerCase();
  if (normalized.includes("food") || normalized.includes("dining") || normalized.includes("booze")) {
    return {
      bg: "bg-pink-50 dark:bg-pink-950/40",
      text: "text-pink-700 dark:text-pink-300",
      border: "border-pink-200 dark:border-pink-800/60",
      dot: "bg-pink-500",
      hex: "#ec4899",
    };
  }
  if (normalized.includes("travel") || normalized.includes("transport") || normalized.includes("uber")) {
    return {
      bg: "bg-blue-50 dark:bg-blue-950/40",
      text: "text-blue-700 dark:text-blue-300",
      border: "border-blue-200 dark:border-blue-800/60",
      dot: "bg-blue-500",
      hex: "#3b82f6",
    };
  }
  if (normalized.includes("subscription")) {
    return {
      bg: "bg-indigo-50 dark:bg-indigo-950/40",
      text: "text-indigo-700 dark:text-indigo-300",
      border: "border-indigo-200 dark:border-indigo-800/60",
      dot: "bg-indigo-500",
      hex: "#6366f1",
    };
  }
  if (normalized.includes("saving")) {
    return {
      bg: "bg-emerald-50 dark:bg-emerald-950/40",
      text: "text-emerald-700 dark:text-emerald-300",
      border: "border-emerald-200 dark:border-emerald-800/60",
      dot: "bg-emerald-500",
      hex: "#10b981",
    };
  }
  if (normalized.includes("income") || normalized.includes("deposit")) {
    return {
      bg: "bg-green-50 dark:bg-green-950/40",
      text: "text-green-700 dark:text-green-300",
      border: "border-green-200 dark:border-green-800/60",
      dot: "bg-green-500",
      hex: "#22c55e",
    };
  }
  if (normalized.includes("transfer")) {
    return {
      bg: "bg-purple-50 dark:bg-purple-950/40",
      text: "text-purple-700 dark:text-purple-300",
      border: "border-purple-200 dark:border-purple-800/60",
      dot: "bg-purple-500",
      hex: "#a855f7",
    };
  }
  if (normalized.includes("bill") || normalized.includes("utilit")) {
    return {
      bg: "bg-amber-50 dark:bg-amber-950/40",
      text: "text-amber-700 dark:text-amber-300",
      border: "border-amber-200 dark:border-amber-800/60",
      dot: "bg-amber-500",
      hex: "#f59e0b",
    };
  }
  return {
    bg: "bg-slate-100 dark:bg-slate-800",
    text: "text-slate-700 dark:text-slate-300",
    border: "border-slate-200 dark:border-slate-700",
    dot: "bg-slate-500",
    hex: "#64748b",
  };
}
