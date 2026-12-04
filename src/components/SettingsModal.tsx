"use client";

import React, { useState } from "react";
import { Globe, LayoutGrid, Lock, Moon, Plus, ShieldCheck, Sun, X } from "lucide-react";
import { CurrencyCode, PublicUser, WidgetId } from "@/types";
import { SUPPORTED_CURRENCIES } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const WIDGET_LABELS: { id: WidgetId; label: string }[] = [
  { id: "balance-overview", label: "Account Balance & Bank Chart" },
  { id: "recent-transactions", label: "Recent Transactions Table" },
  { id: "spending-chart", label: "Spending Overview Charts" },
  { id: "budgets-summary", label: "My Budgets Sidebar" },
  { id: "savings-goals", label: "Savings Goals Summary" },
  { id: "financial-insights", label: "Financial Planning Insights" },
];

export function SettingsModal({
  open,
  onOpenChange,
  user,
  onUpdated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: PublicUser;
  onUpdated: () => void;
}) {
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);

  const updateSettings = async (payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleWidget = (id: WidgetId) => {
    const exists = user.dashboardWidgets.includes(id);
    const next = exists
      ? user.dashboardWidgets.filter((w) => w !== id)
      : [...user.dashboardWidgets, id];
    updateSettings({ dashboardWidgets: next });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    updateSettings({ addCustomCategory: newCategory.trim() });
    setNewCategory("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Security & Personalization</DialogTitle>
          <DialogDescription>
            Customize your FinSight appearance, dashboard widgets, custom categories, and MFA protection.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 text-sm">
          {/* Currency */}
          <div className="flex items-center justify-between rounded-xl border p-3.5 gap-3">
            <div className="flex items-center gap-3">
              <Globe className="h-4 w-4 text-primary shrink-0" />
              <div>
                <p className="font-medium">Display Currency</p>
                <p className="text-xs text-muted-foreground">
                  Choose country currency (India INR default, USA USD, UK GBP)
                </p>
              </div>
            </div>
            <select
              value={user.currencyPreference || "INR"}
              disabled={saving}
              onChange={(e) =>
                updateSettings({
                  currencyPreference: e.target.value as CurrencyCode,
                })
              }
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          {/* Theme */}
          <div className="flex items-center justify-between rounded-xl border p-3.5">
            <div className="flex items-center gap-3">
              {user.themePreference === "dark" ? (
                <Moon className="h-4 w-4 text-primary" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              <div>
                <p className="font-medium">Appearance Theme</p>
                <p className="text-xs text-muted-foreground">
                  Switch between light and dark interface modes
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() =>
                updateSettings({
                  themePreference:
                    user.themePreference === "dark" ? "light" : "dark",
                })
              }
            >
              {user.themePreference === "dark" ? "Dark Mode" : "Light Mode"}
            </Button>
          </div>

          {/* MFA */}
          <div className="flex items-center justify-between rounded-xl border p-3.5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <div>
                <p className="font-medium">Two-Factor Authentication (MFA)</p>
                <p className="text-xs text-muted-foreground">
                  Require a 6-digit verification code on sign in
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant={user.mfaEnabled ? "primary" : "outline"}
              disabled={saving}
              onClick={() => updateSettings({ mfaEnabled: !user.mfaEnabled })}
            >
              {user.mfaEnabled ? "Enabled" : "Disabled"}
            </Button>
          </div>

          {/* Encryption Info */}
          <div className="flex items-center justify-between rounded-xl border bg-muted/30 p-3.5 text-xs">
            <span className="inline-flex items-center gap-2 font-medium">
              <Lock className="h-3.5 w-3.5 text-primary" />
              Encrypted Tax ID on file
            </span>
            <span className="font-mono text-muted-foreground">{user.ssnMasked}</span>
          </div>

          {/* Dashboard Widgets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <LayoutGrid className="h-3.5 w-3.5" />
              Configurable Dashboard Widgets
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {WIDGET_LABELS.map((w) => {
                const active = user.dashboardWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWidget(w.id)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs text-left transition-colors ${
                      active
                        ? "border-primary bg-primary/10 text-foreground font-medium"
                        : "text-muted-foreground"
                    }`}
                  >
                    <span className="truncate pr-2">{w.label}</span>
                    <span>{active ? "Shown" : "Hidden"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Spending Categories */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Custom Spending Categories
            </p>
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <Input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="e.g. Fitness, Pet Care"
                className="h-9 text-xs"
              />
              <Button type="submit" size="sm" disabled={saving}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
            {user.customCategories.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {user.customCategories.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 rounded-full border bg-muted px-2.5 py-0.5 text-xs"
                  >
                    {c}
                    <button
                      type="button"
                      onClick={() => updateSettings({ removeCustomCategory: c })}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
