export type AccountType = "checking" | "savings" | "credit";

export type CurrencyCode = "INR" | "USD" | "GBP";

export type TransactionType = "debit" | "credit";

export type TransactionStatus = "Success" | "Pending" | "Flagged";

export type CardTheme = "purple" | "blue" | "emerald" | "slate";

export type WidgetId =
  | "balance-overview"
  | "recent-transactions"
  | "spending-chart"
  | "budgets-summary"
  | "savings-goals"
  | "financial-insights";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  address1: string;
  city: string;
  state: string;
  postalCode: string;
  dateOfBirth: string;
  ssnEncrypted: string;
  mfaEnabled: boolean;
  themePreference: "light" | "dark";
  currencyPreference: CurrencyCode;
  dashboardWidgets: WidgetId[];
  customCategories: string[];
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash" | "ssnEncrypted"> & {
  ssnMasked: string;
};

export interface BankAccount {
  id: string;
  userId: string;
  institutionId: string;
  institutionName: string;
  accountName: string;
  officialName: string;
  type: AccountType;
  mask: string;
  sharableId: string;
  currentBalance: number;
  availableBalance: number;
  cardTheme: CardTheme;
  expiry: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  bankAccountId: string;
  name: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  category: string;
  date: string;
  paymentChannel: "online" | "in store" | "transfer" | "ach";
  note?: string;
  recipientEmail?: string;
  recipientSharableId?: string;
  isFraudFlagged?: boolean;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  limitAmount: number;
  period: "monthly" | "custom";
  color: "blue" | "pink" | "green" | "purple" | "amber";
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  category: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "transaction" | "budget" | "goal" | "security" | "balance";
  read: boolean;
  createdAt: string;
}

export interface MfaChallenge {
  id: string;
  userId: string;
  code: string;
  purpose: "login" | "recovery";
  expiresAt: string;
}

export interface FinSightDatabase {
  users: User[];
  bankAccounts: BankAccount[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  notifications: NotificationItem[];
  mfaChallenges: MfaChallenge[];
}

export interface FinancialInsight {
  id: string;
  title: string;
  description: string;
  severity: "info" | "warning" | "positive";
  metric?: string;
}
