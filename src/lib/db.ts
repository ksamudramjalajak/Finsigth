import fs from "fs";
import path from "path";
import crypto from "crypto";
import { FinSightDatabase, PublicUser, User } from "@/types";
import { decryptSensitive, encryptSensitive, hashPassword } from "./security";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "finsight-db.json");

function daysAgoIso(days: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 25, 0, 0);
  return d.toISOString();
}

function createInitialDatabase(): FinSightDatabase {
  const jarasoId = "usr_jaraso_01";
  const alexId = "usr_alex_02";

  const plaidCheckingId = "bank_plaid_checking_01";
  const chaseSavingsId = "bank_chase_savings_02";
  const alexCheckingId = "bank_alex_checking_03";

  const nowIso = new Date().toISOString();

  return {
    users: [
      {
        id: jarasoId,
        email: "jaraso@gmail.com",
        passwordHash: hashPassword("FinSight@2025"),
        firstName: "Jaraso",
        lastName: "Reddy",
        address1: "Vastunagar, Mangalpalli",
        city: "Hyderabad",
        state: "TS",
        postalCode: "501510",
        dateOfBirth: "2002-06-15",
        ssnEncrypted: encryptSensitive("1234"),
        mfaEnabled: false,
        themePreference: "light",
        currencyPreference: "INR",
        dashboardWidgets: [
          "balance-overview",
          "recent-transactions",
          "spending-chart",
          "budgets-summary",
          "savings-goals",
          "financial-insights",
        ],
        customCategories: [],
        createdAt: daysAgoIso(60),
      },
      {
        id: alexId,
        email: "alex@finsight.app",
        passwordHash: hashPassword("FinSight@2025"),
        firstName: "Alex",
        lastName: "Morgan",
        address1: "420 Market Street",
        city: "San Francisco",
        state: "CA",
        postalCode: "94105",
        dateOfBirth: "1999-03-22",
        ssnEncrypted: encryptSensitive("9012"),
        mfaEnabled: false,
        themePreference: "light",
        currencyPreference: "INR",
        dashboardWidgets: [
          "balance-overview",
          "recent-transactions",
          "spending-chart",
          "budgets-summary",
          "savings-goals",
          "financial-insights",
        ],
        customCategories: [],
        createdAt: daysAgoIso(45),
      },
    ],
    bankAccounts: [
      {
        id: plaidCheckingId,
        userId: jarasoId,
        institutionId: "ins_chase",
        institutionName: "Plaid Bank",
        accountName: "Plaid Checking",
        officialName: "Plaid Gold Standard 0% Interest Checking",
        type: "checking",
        mask: "1234",
        sharableId: "fs_plaid_checking_1234",
        currentBalance: 1110.0,
        availableBalance: 1110.0,
        cardTheme: "purple",
        expiry: "08/27",
        createdAt: daysAgoIso(55),
      },
      {
        id: chaseSavingsId,
        userId: jarasoId,
        institutionId: "ins_bofa",
        institutionName: "Bank of America",
        accountName: "Advantage Savings",
        officialName: "Bank of America Advantage Savings",
        type: "savings",
        mask: "4821",
        sharableId: "fs_bofa_savings_4821",
        currentBalance: 3450.5,
        availableBalance: 3450.5,
        cardTheme: "blue",
        expiry: "11/28",
        createdAt: daysAgoIso(40),
      },
      {
        id: alexCheckingId,
        userId: alexId,
        institutionId: "ins_citi",
        institutionName: "Citibank",
        accountName: "Citi Priority Checking",
        officialName: "Citibank Priority Checking Account",
        type: "checking",
        mask: "4410",
        sharableId: "fs_citi_alex_4410",
        currentBalance: 2780.0,
        availableBalance: 2780.0,
        cardTheme: "emerald",
        expiry: "04/28",
        createdAt: daysAgoIso(35),
      },
    ],
    transactions: [
      {
        id: "tx_01",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "Uber 072515 SFPOOL",
        amount: 6.33,
        type: "debit",
        status: "Success",
        category: "Travel",
        date: daysAgoIso(1, 17),
        paymentChannel: "online",
      },
      {
        id: "tx_02",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "Uber 063015 SFPOOL",
        amount: 5.4,
        type: "debit",
        status: "Success",
        category: "Travel",
        date: daysAgoIso(2, 16),
        paymentChannel: "online",
      },
      {
        id: "tx_03",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "United Airlines Refund",
        amount: 500.0,
        type: "credit",
        status: "Success",
        category: "Travel",
        date: daysAgoIso(3, 14),
        paymentChannel: "online",
        note: "Flight itinerary credit",
      },
      {
        id: "tx_04",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "McDonalds",
        amount: 12.0,
        type: "debit",
        status: "Success",
        category: "Food and Dining",
        date: daysAgoIso(4, 13),
        paymentChannel: "in store",
      },
      {
        id: "tx_05",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "Starbucks",
        amount: 4.33,
        type: "debit",
        status: "Success",
        category: "Food and Dining",
        date: daysAgoIso(5, 9),
        paymentChannel: "in store",
      },
      {
        id: "tx_06",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "SparkFun Electronics",
        amount: 89.4,
        type: "debit",
        status: "Success",
        category: "Shopping",
        date: daysAgoIso(6, 11),
        paymentChannel: "online",
      },
      {
        id: "tx_07",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "Spotify & Netflix Bundle",
        amount: 24.99,
        type: "debit",
        status: "Success",
        category: "Subscriptions",
        date: daysAgoIso(8, 8),
        paymentChannel: "online",
      },
      {
        id: "tx_08",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "Whole Foods Market",
        amount: 63.67,
        type: "debit",
        status: "Success",
        category: "Food and Dining",
        date: daysAgoIso(10, 18),
        paymentChannel: "in store",
      },
      {
        id: "tx_09",
        userId: jarasoId,
        bankAccountId: plaidCheckingId,
        name: "ConEdison Electric",
        amount: 74.2,
        type: "debit",
        status: "Success",
        category: "Bills & Utilities",
        date: daysAgoIso(12, 10),
        paymentChannel: "ach",
      },
      {
        id: "tx_10",
        userId: jarasoId,
        bankAccountId: chaseSavingsId,
        name: "Payroll Direct Deposit",
        amount: 1850.0,
        type: "credit",
        status: "Success",
        category: "Income",
        date: daysAgoIso(7, 6),
        paymentChannel: "ach",
        note: "Bi-weekly salary deposit",
      },
      {
        id: "tx_11",
        userId: jarasoId,
        bankAccountId: chaseSavingsId,
        name: "Auto Savings Vault",
        amount: 100.0,
        type: "debit",
        status: "Success",
        category: "Savings",
        date: daysAgoIso(9, 9),
        paymentChannel: "transfer",
      },
      {
        id: "tx_12",
        userId: alexId,
        bankAccountId: alexCheckingId,
        name: "Direct Deposit",
        amount: 2400.0,
        type: "credit",
        status: "Success",
        category: "Income",
        date: daysAgoIso(4, 9),
        paymentChannel: "ach",
      },
    ],
    budgets: [
      {
        id: "bgt_01",
        userId: jarasoId,
        category: "Subscriptions",
        limitAmount: 50,
        period: "monthly",
        color: "blue",
        createdAt: daysAgoIso(25),
      },
      {
        id: "bgt_02",
        userId: jarasoId,
        category: "Food and Dining",
        limitAmount: 200,
        period: "monthly",
        color: "pink",
        createdAt: daysAgoIso(25),
      },
      {
        id: "bgt_03",
        userId: jarasoId,
        category: "Savings",
        limitAmount: 150,
        period: "monthly",
        color: "green",
        createdAt: daysAgoIso(25),
      },
      {
        id: "bgt_04",
        userId: jarasoId,
        category: "Bills & Utilities",
        limitAmount: 120,
        period: "monthly",
        color: "amber",
        createdAt: daysAgoIso(25),
      },
    ],
    savingsGoals: [
      {
        id: "goal_01",
        userId: jarasoId,
        name: "Vacation Fund",
        targetAmount: 1000,
        currentAmount: 650,
        deadline: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
        category: "Travel",
        createdAt: daysAgoIso(20),
      },
      {
        id: "goal_02",
        userId: jarasoId,
        name: "Emergency Reserve",
        targetAmount: 5000,
        currentAmount: 2800,
        deadline: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
        category: "Safety Net",
        createdAt: daysAgoIso(45),
      },
    ],
    notifications: [
      {
        id: "notif_01",
        userId: jarasoId,
        title: "Payroll Deposit Received",
        message: "Direct deposit of $1,850.00 credited to Advantage Savings.",
        type: "balance",
        read: false,
        createdAt: daysAgoIso(1, 9),
      },
      {
        id: "notif_02",
        userId: jarasoId,
        title: "Savings Goal Progress",
        message: "You are 65% of the way to your Vacation Fund ($1,000) goal!",
        type: "goal",
        read: false,
        createdAt: daysAgoIso(2, 11),
      },
      {
        id: "notif_03",
        userId: jarasoId,
        title: "Security Encryption Active",
        message: "AES-256-GCM encryption and session protection are active on your account.",
        type: "security",
        read: true,
        createdAt: nowIso,
      },
    ],
    mfaChallenges: [],
  };
}

function ensureDatabaseFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
  }
}

export function readDb(): FinSightDatabase {
  ensureDatabaseFile();
  const raw = fs.readFileSync(DB_PATH, "utf8");
  return JSON.parse(raw) as FinSightDatabase;
}

export function writeDb(db: FinSightDatabase): void {
  ensureDatabaseFile();
  const tempPath = `${DB_PATH}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tempPath, DB_PATH);
}

export function updateDb<T>(mutator: (db: FinSightDatabase) => T): T {
  const db = readDb();
  const result = mutator(db);
  writeDb(db);
  return result;
}

export function toPublicUser(user: User): PublicUser {
  const decryptedSsn = decryptSensitive(user.ssnEncrypted);
  const last4 = decryptedSsn.slice(-4) || "0000";
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    address1: user.address1,
    city: user.city,
    state: user.state,
    postalCode: user.postalCode,
    dateOfBirth: user.dateOfBirth,
    mfaEnabled: user.mfaEnabled,
    themePreference: user.themePreference,
    currencyPreference: user.currencyPreference ?? "INR",
    dashboardWidgets: user.dashboardWidgets,
    customCategories: user.customCategories,
    createdAt: user.createdAt,
    ssnMasked: `***-**-${last4}`,
  };
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}
