"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import CountUp from "react-countup";
import {
  ArrowLeftRight,
  Bell,
  Building2,
  CheckCheck,
  History,
  Home,
  Landmark,
  LogOut,
  Menu,
  Moon,
  PieChart,
  PiggyBank,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Target,
  Wallet,
  X,
} from "lucide-react";
import {
  BankAccount,
  CurrencyCode,
  FinancialInsight,
  NotificationItem,
  PublicUser,
  SavingsGoal,
  Transaction,
} from "@/types";
import { DEFAULT_CATEGORIES } from "@/lib/categorizer";
import {
  formatCurrency,
  formatDateTime,
  getCategoryColor,
  getCurrencyInfo,
  SUPPORTED_CURRENCIES,
} from "@/lib/utils";
import { FinSightLogo } from "@/components/FinSightLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { BankCard } from "@/components/BankCard";
import { DoughnutChart } from "@/components/DoughnutChart";
import { ConnectBankModal } from "@/components/ConnectBankModal";
import { SpendingCharts } from "@/components/SpendingCharts";
import { BudgetsView, EnrichedBudget } from "@/components/BudgetsView";
import { GoalsView } from "@/components/GoalsView";
import { TransferFundsView } from "@/components/TransferFundsView";
import {
  NewTransactionModal,
  TransactionDetailModal,
} from "@/components/TransactionModal";
import { SettingsModal } from "@/components/SettingsModal";

export interface DashboardPayload {
  user: PublicUser;
  bankAccounts: BankAccount[];
  transactions: Transaction[];
  budgets: EnrichedBudget[];
  savingsGoals: SavingsGoal[];
  notifications: NotificationItem[];
  insights: FinancialInsight[];
  totalCurrentBalance: number;
  totalBanks: number;
  serverTimestamp: string;
}

type NavTab =
  | "home"
  | "banks"
  | "transactions"
  | "spending"
  | "budgets"
  | "goals"
  | "transfer";

export function FinSightApp({ initialData }: { initialData: DashboardPayload }) {
  const router = useRouter();
  const [data, setData] = useState<DashboardPayload>(initialData);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [selectedBankId, setSelectedBankId] = useState<string>(
    initialData.bankAccounts[0]?.id || ""
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals & Popovers
  const [connectBankOpen, setConnectBankOpen] = useState(false);
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Transaction History Filters
  const [txSearch, setTxSearch] = useState("");
  const [txCategoryFilter, setTxCategoryFilter] = useState("all");
  const [txBankFilter, setTxBankFilter] = useState("all");

  // Real-time refresh state
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/sign-in");
        return;
      }
      if (res.ok) {
        const next: DashboardPayload = await res.json();
        setData(next);
        setSelectedBankId((prev) =>
          next.bankAccounts.some((b) => b.id === prev)
            ? prev
            : next.bankAccounts[0]?.id || ""
        );
      }
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, [router]);

  // Apply dark/light theme class
  useEffect(() => {
    const root = document.documentElement;
    if (data.user.themePreference === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [data.user.themePreference]);

  // Real-time polling every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchDashboard(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const handleSignOut = async () => {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.push("/sign-in");
    router.refresh();
  };

  const handleToggleTheme = async () => {
    const nextTheme = data.user.themePreference === "dark" ? "light" : "dark";
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ themePreference: nextTheme }),
    });
    fetchDashboard(true);
  };

  const handleChangeCurrency = async (nextCurrency: CurrencyCode) => {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currencyPreference: nextCurrency }),
    });
    fetchDashboard(true);
  };

  const currency: CurrencyCode = data.user.currencyPreference ?? "INR";
  const currencyInfo = getCurrencyInfo(currency);

  const handleMarkNotificationsRead = async (id?: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAll: true }),
    });
    fetchDashboard(true);
  };

  const selectedBank = useMemo(
    () =>
      data.bankAccounts.find((b) => b.id === selectedBankId) ||
      data.bankAccounts[0],
    [data.bankAccounts, selectedBankId]
  );

  const bankScopedTransactions = useMemo(() => {
    if (!selectedBank) return data.transactions;
    return data.transactions.filter((t) => t.bankAccountId === selectedBank.id);
  }, [data.transactions, selectedBank]);

  const filteredHistory = useMemo(() => {
    return data.transactions.filter((tx) => {
      if (txBankFilter !== "all" && tx.bankAccountId !== txBankFilter) {
        return false;
      }
      if (
        txCategoryFilter !== "all" &&
        tx.category.toLowerCase() !== txCategoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (txSearch.trim()) {
        const q = txSearch.toLowerCase();
        return (
          tx.name.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          (tx.note?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [data.transactions, txBankFilter, txCategoryFilter, txSearch]);

  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const fullName = `${data.user.firstName} ${data.user.lastName}`.trim();
  const initials = `${data.user.firstName[0] || "U"}`.toUpperCase();
  const widgets = data.user.dashboardWidgets;

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="h-4 w-4" /> },
    { id: "banks", label: "My Banks", icon: <Building2 className="h-4 w-4" /> },
    {
      id: "transactions",
      label: "Transaction History",
      icon: <History className="h-4 w-4" />,
    },
    {
      id: "spending",
      label: "Spending & Insights",
      icon: <PieChart className="h-4 w-4" />,
    },
    { id: "budgets", label: "Budgets", icon: <Wallet className="h-4 w-4" /> },
    { id: "goals", label: "Savings Goals", icon: <Target className="h-4 w-4" /> },
    {
      id: "transfer",
      label: "Transfer Funds",
      icon: <ArrowLeftRight className="h-4 w-4" />,
    },
  ];

  const allCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...data.user.customCategories])
  );

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <FinSightLogo size="md" />
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "finsight-gradient-btn text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setConnectBankOpen(true);
              setMobileNavOpen(false);
            }}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Landmark className="h-4 w-4" />
            <span>Connect Bank</span>
          </button>
        </nav>
      </div>

      <div className="space-y-2 border-t pt-4">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Settings className="h-4 w-4" />
          <span>Settings & Security</span>
        </button>

        <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full finsight-gradient-btn text-white flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{fullName}</p>
              <p className="text-[11px] text-muted-foreground truncate">
                {data.user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign Out"
            className="p-1.5 text-muted-foreground hover:text-destructive rounded-lg"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r bg-card/70 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-68 bg-card h-full border-r shadow-xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-3 top-4 p-1.5 rounded-lg text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/85 backdrop-blur-md px-4 sm:px-7 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border hover:bg-muted"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight">
                Welcome, <span className="text-primary">{data.user.firstName}</span>
              </h1>
              <p className="text-[11px] text-muted-foreground hidden sm:block">
                Access & manage your accounts, budgets, and transactions in real time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select display currency"
              value={currency}
              onChange={(e) =>
                handleChangeCurrency(e.target.value as CurrencyCode)
              }
              className="h-8 rounded-lg border bg-card px-2 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Switch country currency (India INR, USA USD, UK GBP)"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => fetchDashboard(false)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border bg-card px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
              title="Sync live balances and transactions"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-emerald-500 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              <span>Live Sync</span>
            </button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setNewTxOpen(true)}
              className="hidden md:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              Record Tx
            </Button>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="p-2 rounded-lg border bg-card hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Toggle theme"
            >
              {data.user.themePreference === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg border bg-card hover:bg-muted"
                title="Notifications & Alerts"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 h-4 min-w-[16px] px-1 rounded-full bg-fuchsia-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border bg-card shadow-xl z-40 overflow-hidden">
                  <div className="flex items-center justify-between border-b px-4 py-3">
                    <span className="text-sm font-semibold">Smart Alerts</span>
                    <button
                      type="button"
                      onClick={() => handleMarkNotificationsRead()}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y">
                    {data.notifications.length === 0 ? (
                      <p className="p-4 text-xs text-muted-foreground text-center">
                        No alerts yet.
                      </p>
                    ) : (
                      data.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkNotificationsRead(n.id)}
                          className={`w-full text-left px-4 py-3 hover:bg-muted/40 transition-colors ${
                            !n.read ? "bg-primary/5" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold flex items-center gap-1.5">
                              {!n.read && (
                                <span className="h-2 w-2 rounded-full bg-primary" />
                              )}
                              {n.title}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDateTime(n.createdAt).dateDay}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {n.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-lg border bg-card hover:bg-muted"
              title="Customize Dashboard & Security"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 p-4 sm:p-7">
          {activeTab === "home" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Center Column */}
              <div className="xl:col-span-8 space-y-6">
                {/* Total Balance Card */}
                {widgets.includes("balance-overview") && (
                  <section className="rounded-2xl border bg-card p-5 flex flex-col sm:flex-row items-center gap-5 shadow-xs">
                    <DoughnutChart accounts={data.bankAccounts} currency={currency} />
                    <div className="flex-1 w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">
                          Bank Accounts: {data.totalBanks}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          Total Current Balance
                        </p>
                        <div className="text-3xl font-bold tracking-tight mt-0.5">
                          <CountUp
                            end={data.totalCurrentBalance}
                            decimals={2}
                            prefix={currencyInfo.symbol}
                            duration={0.8}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConnectBankOpen(true)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add bank
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setActiveTab("transfer")}
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                          Transfer
                        </Button>
                      </div>
                    </div>
                  </section>
                )}

                {/* Recent Transactions (Matching Report Page 20) */}
                {widgets.includes("recent-transactions") && (
                  <section className="rounded-2xl border bg-card p-5 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-lg font-bold tracking-tight">
                        Recent transactions
                      </h2>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setNewTxOpen(true)}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          New
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveTab("transactions")}
                        >
                          View all
                        </Button>
                      </div>
                    </div>

                    {/* Bank Tabs */}
                    <div className="flex items-center gap-4 border-b overflow-x-auto no-scrollbar">
                      {data.bankAccounts.map((bank) => {
                        const isActive = selectedBank?.id === bank.id;
                        return (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => setSelectedBankId(bank.id)}
                            className={`pb-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                              isActive
                                ? "border-primary text-primary"
                                : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {bank.accountName}
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Bank Info Strip */}
                    {selectedBank && (
                      <div className="flex items-center justify-between rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/40 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full finsight-gradient-btn text-white flex items-center justify-center font-bold text-xs">
                            {selectedBank.accountName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">
                              {selectedBank.accountName}
                            </p>
                            <p className="text-sm font-bold text-primary">
                              {formatCurrency(selectedBank.currentBalance, currency)}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-medium capitalize">
                          {selectedBank.type}
                        </span>
                      </div>
                    )}

                    {/* Transactions Table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-xs text-muted-foreground text-left">
                            <th className="py-2.5 pr-3 font-medium">Transaction</th>
                            <th className="py-2.5 px-3 font-medium">Amount</th>
                            <th className="py-2.5 px-3 font-medium">Status</th>
                            <th className="py-2.5 px-3 font-medium hidden sm:table-cell">
                              Date
                            </th>
                            <th className="py-2.5 pl-3 font-medium">Category</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {bankScopedTransactions.slice(0, 7).map((tx) => {
                            const cat = getCategoryColor(tx.category);
                            return (
                              <tr
                                key={tx.id}
                                onClick={() => setSelectedTx(tx)}
                                className="cursor-pointer hover:bg-muted/40 transition-colors"
                              >
                                <td className="py-3 pr-3 font-medium">
                                  <div className="flex items-center gap-2.5">
                                    <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-[11px] font-bold shrink-0">
                                      {tx.name[0]?.toUpperCase() || "T"}
                                    </div>
                                    <span className="truncate max-w-[170px] sm:max-w-[220px]">
                                      {tx.name}
                                    </span>
                                  </div>
                                </td>
                                <td
                                  className={`py-3 px-3 font-semibold whitespace-nowrap ${
                                    tx.type === "credit"
                                      ? "text-emerald-600"
                                      : "text-foreground"
                                  }`}
                                >
                                  {tx.type === "credit" ? "-" : ""}
                                  {formatCurrency(tx.amount, currency)}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                      tx.status === "Flagged"
                                        ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        tx.status === "Flagged"
                                          ? "bg-amber-500"
                                          : "bg-emerald-500"
                                      }`}
                                    />
                                    {tx.status}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-xs text-muted-foreground whitespace-nowrap hidden sm:table-cell">
                                  {formatDateTime(tx.date).dateTime}
                                </td>
                                <td className="py-3 pl-3">
                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cat.bg} ${cat.text} ${cat.border}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${cat.dot}`}
                                    />
                                    {tx.category}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {bankScopedTransactions.length === 0 && (
                        <p className="text-center text-xs text-muted-foreground py-6">
                          No transactions recorded for this bank account yet.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* Spending Charts Widget */}
                {widgets.includes("spending-chart") && (
                  <section className="rounded-2xl border bg-card p-5 shadow-xs">
                    <SpendingCharts
                      transactions={data.transactions}
                      insights={data.insights}
                      currency={currency}
                      compact
                    />
                  </section>
                )}

                {/* Savings Goals Strip Widget */}
                {widgets.includes("savings-goals") && (
                  <section className="rounded-2xl border bg-card p-5 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold flex items-center gap-2">
                        <PiggyBank className="h-4 w-4 text-primary" />
                        Savings Goals
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab("goals")}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Manage goals
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {data.savingsGoals.map((goal) => {
                        const pct = Math.min(
                          100,
                          Math.round((goal.currentAmount / goal.targetAmount) * 100)
                        );
                        return (
                          <div
                            key={goal.id}
                            className="rounded-xl border bg-muted/30 p-3.5 space-y-2"
                          >
                            <div className="flex justify-between text-xs font-semibold">
                              <span>{goal.name}</span>
                              <span>{pct}%</span>
                            </div>
                            <Progress value={pct} indicatorClassName="bg-emerald-500" />
                            <div className="flex justify-between text-[11px] text-muted-foreground">
                              <span>{formatCurrency(goal.currentAmount, currency)} saved</span>
                              <span>Target {formatCurrency(goal.targetAmount, currency)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Financial Insights Widget */}
                {widgets.includes("financial-insights") &&
                  data.insights.length > 0 && (
                    <section className="rounded-2xl border bg-card p-5 space-y-3 shadow-xs">
                      <h3 className="text-base font-bold">Financial Planning Insights</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {data.insights.slice(0, 4).map((ins) => (
                          <div
                            key={ins.id}
                            className="rounded-xl border bg-muted/25 p-3 space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-semibold">{ins.title}</p>
                              {ins.metric && (
                                <span className="text-xs font-bold text-primary">
                                  {ins.metric}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              {ins.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
              </div>

              {/* Right Profile & Budgets Sidebar (Matching Report Page 20) */}
              <aside className="xl:col-span-4 space-y-6">
                <div className="rounded-2xl border bg-card overflow-hidden shadow-xs">
                  <div className="profile-banner h-24 w-full" />
                  <div className="px-5 pb-5">
                    <div className="-mt-9 mb-3 h-16 w-16 rounded-full border-4 border-card bg-white dark:bg-zinc-900 shadow flex items-center justify-center text-2xl font-bold text-primary">
                      {initials}
                    </div>
                    <h3 className="text-lg font-bold">{fullName}</h3>
                    <p className="text-xs text-muted-foreground">{data.user.email}</p>

                    {/* My Banks */}
                    <div className="mt-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">My Banks</h4>
                        <button
                          type="button"
                          onClick={() => setConnectBankOpen(true)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add bank
                        </button>
                      </div>

                      <div className="space-y-4">
                        {data.bankAccounts.slice(0, 2).map((acc) => (
                          <BankCard
                            key={acc.id}
                            account={acc}
                            userName={data.user.firstName}
                            currency={currency}
                            compact
                          />
                        ))}
                      </div>
                    </div>

                    {/* My Budgets */}
                    {widgets.includes("budgets-summary") && (
                      <div className="mt-6 pt-5 border-t space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-semibold">My budgets</h4>
                          <button
                            type="button"
                            onClick={() => setActiveTab("budgets")}
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            Manage
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {data.budgets.map((b) => {
                            const pct = Math.min(
                              100,
                              b.limitAmount > 0
                                ? Math.round((b.spentAmount / b.limitAmount) * 100)
                                : 0
                            );
                            const over = b.remainingAmount < 0;
                            return (
                              <div
                                key={b.id}
                                className="rounded-xl border bg-muted/25 p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold">{b.category}</span>
                                  <span
                                    className={`font-medium ${
                                      over ? "text-rose-600" : "text-primary"
                                    }`}
                                  >
                                    {over
                                      ? `${formatCurrency(Math.abs(b.remainingAmount), currency)} over`
                                      : `${formatCurrency(b.remainingAmount, currency)} left`}
                                  </span>
                                </div>
                                <Progress
                                  value={pct}
                                  indicatorClassName={
                                    over
                                      ? "bg-rose-500"
                                      : b.color === "pink"
                                      ? "bg-pink-500"
                                      : b.color === "green"
                                      ? "bg-emerald-500"
                                      : "bg-blue-500"
                                  }
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </aside>
            </div>
          )}

          {activeTab === "banks" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">My Bank Accounts</h2>
                  <p className="text-sm text-muted-foreground">
                    All linked institutions, card details, and sharable IDs for instant transfers.
                  </p>
                </div>
                <Button onClick={() => setConnectBankOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Connect New Bank
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {data.bankAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-2xl border bg-card p-4 space-y-3 shadow-xs"
                  >
                    <BankCard account={acc} userName={fullName} currency={currency} />
                    <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                      <span className="capitalize">Type: {acc.type}</span>
                      <span>
                        Available: {formatCurrency(acc.availableBalance, currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "transactions" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Transaction History
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Click any transaction to inspect metadata or edit its spending category.
                  </p>
                </div>
                <Button onClick={() => setNewTxOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Record Transaction
                </Button>
              </div>

              {/* Filter Bar */}
              <div className="rounded-2xl border bg-card p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="relative md:col-span-2">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search merchant, category, or notes..."
                    className="pl-9"
                  />
                </div>
                <select
                  value={txBankFilter}
                  onChange={(e) => setTxBankFilter(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="all">All Bank Accounts</option>
                  {data.bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.accountName}
                    </option>
                  ))}
                </select>
                <select
                  value={txCategoryFilter}
                  onChange={(e) => setTxCategoryFilter(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="all">All Categories</option>
                  {allCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl border bg-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40">
                      <tr className="border-b text-xs text-muted-foreground text-left">
                        <th className="p-3.5 font-medium">Transaction</th>
                        <th className="p-3.5 font-medium">Account</th>
                        <th className="p-3.5 font-medium">Amount</th>
                        <th className="p-3.5 font-medium">Status</th>
                        <th className="p-3.5 font-medium">Date</th>
                        <th className="p-3.5 font-medium">Category</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredHistory.map((tx) => {
                        const cat = getCategoryColor(tx.category);
                        const bank = data.bankAccounts.find(
                          (b) => b.id === tx.bankAccountId
                        );
                        return (
                          <tr
                            key={tx.id}
                            onClick={() => setSelectedTx(tx)}
                            className="cursor-pointer hover:bg-muted/40 transition-colors"
                          >
                            <td className="p-3.5 font-medium">
                              <div className="flex items-center gap-2">
                                {tx.isFraudFlagged && (
                                  <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
                                )}
                                <span>{tx.name}</span>
                              </div>
                            </td>
                            <td className="p-3.5 text-xs text-muted-foreground">
                              {bank?.accountName || "Linked Bank"}
                            </td>
                            <td
                              className={`p-3.5 font-semibold ${
                                tx.type === "credit"
                                  ? "text-emerald-600"
                                  : "text-foreground"
                              }`}
                            >
                              {tx.type === "credit" ? "+" : "-"}
                              {formatCurrency(tx.amount, currency)}
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                  tx.status === "Flagged"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                }`}
                              >
                                {tx.status}
                              </span>
                            </td>
                            <td className="p-3.5 text-xs text-muted-foreground whitespace-nowrap">
                              {formatDateTime(tx.date).dateTime}
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cat.bg} ${cat.text} ${cat.border}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${cat.dot}`}
                                />
                                {tx.category}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredHistory.length === 0 && (
                    <div className="p-10 text-center text-sm text-muted-foreground">
                      No matching transactions found.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "spending" && (
            <SpendingCharts
              transactions={data.transactions}
              insights={data.insights}
              currency={currency}
            />
          )}

          {activeTab === "budgets" && (
            <BudgetsView
              budgets={data.budgets}
              customCategories={data.user.customCategories}
              currency={currency}
              onChanged={() => fetchDashboard(true)}
            />
          )}

          {activeTab === "goals" && (
            <GoalsView
              goals={data.savingsGoals}
              banks={data.bankAccounts}
              currency={currency}
              onChanged={() => fetchDashboard(true)}
            />
          )}

          {activeTab === "transfer" && (
            <TransferFundsView
              banks={data.bankAccounts}
              currency={currency}
              onTransferComplete={() => fetchDashboard(true)}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <ConnectBankModal
        open={connectBankOpen}
        onOpenChange={setConnectBankOpen}
        currency={currency}
        onBankConnected={() => fetchDashboard(true)}
      />

      <NewTransactionModal
        open={newTxOpen}
        onOpenChange={setNewTxOpen}
        banks={data.bankAccounts}
        categories={data.user.customCategories}
        currency={currency}
        onCreated={() => fetchDashboard(true)}
      />

      <TransactionDetailModal
        transaction={selectedTx}
        categories={data.user.customCategories}
        currency={currency}
        onClose={() => setSelectedTx(null)}
        onUpdated={() => fetchDashboard(true)}
      />

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        user={data.user}
        onUpdated={() => fetchDashboard(true)}
      />
    </div>
  );
}
