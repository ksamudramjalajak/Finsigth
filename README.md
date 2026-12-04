# FinSight — Modern Personal Banking & Financial Insights App

## About

**FinSight** is a modern personal banking and financial management web application designed to eliminate fragmented financial tracking across multiple accounts. Instead of switching between separate banking portals, FinSight consolidates linked bank balances, recent transactions, categorized spending analytics, monthly budgets, savings goals, and fund transfers into a single, intuitive real-time dashboard.

### Why FinSight?
- **Centralized Financial Overview**: View all connected bank accounts and total balances in one unified workspace.
- **Real-Time Tracking & Smart Alerts**: Get instant balance updates, automatic transaction categorization, unusual-activity flags, and budget threshold warnings (`80%` / `100%`).
- **Actionable Insights & Goal Planning**: Visualize spending patterns with interactive charts, track savings progress, and get monthly savings pace recommendations.
- **Multi-Country Currency Support**: Built primarily for **India (`INR ₹`)** alongside **USA (`USD $`)** and **UK (`GBP £`)** with instant switching from the header or settings.

### Tech Stack
- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI, Lucide Icons
- **Data Visualization**: Chart.js (`react-chartjs-2`), `react-countup`
- **Backend & Security**: Next.js API Routes, Zod validation, `scrypt` salted password hashing, `aes-256-gcm` encryption, HMAC-SHA256 signed HTTP-only session cookies, optional 2FA/MFA, and Nodemailer SMTP recovery

### Project Credits
Real-Time / Field-Based Research Project (2024–2025) — Department of Computer Science and Engineering, **CVR College of Engineering** (Affiliated to JNTUH, Hyderabad)
- **Authors**: K. Jalaja (`23B81A0517`), Rajeevi Madhireddy (`23B81A0540`), Sowmith Bachu (`23B81A0548`)
- **Project Guide**: Dr. S. Srinivasulu

---

## Key Features Implemented

- **Authentication & Security**
  - Sign In (`/sign-in`), Sign Up (`/sign-up`), and Account Recovery (`/recover`)
  - Optional Multi-Factor Authentication (6-digit OTP challenge toggleable in Settings & Security)
  - `scrypt` salted password hashing, AES-256-GCM sensitive field encryption, and HMAC-SHA256 signed HTTP-only session cookies
- **Centralized Banking Dashboard (`/`)**
  - Combined balance summary with animated `CountUp` and `Chart.js` Doughnut chart across linked accounts
  - Real-time polling sync (`Live Sync`) + Smart Notifications Center (transaction alerts, budget warnings, goal milestones, fraud flags)
  - Multi-country currency switcher (`India INR ₹` default, `USA USD $`, `UK GBP £`), configurable dashboard widgets, custom spending categories, and Light / Dark theme switching
- **Plaid-Style Bank Linking (`Connect Bank`)**
  - Interactive institution picker modal with search across 17 banks/credit unions, including Indian banks (`State Bank of India`, `HDFC Bank`, `ICICI Bank`, `Axis Bank`, `Kotak Mahindra Bank`) and international institutions (`Chase`, `Bank of America`, `Wells Fargo`, `Citibank`, `U.S. Bank`, `Capital One`, `PNC Bank`, `USAA`, `American Express`, `TD Bank`, `Regions Bank`, `Navy Federal Credit Union`)
- **Transaction Tracking & Categorization**
  - Bank-tabbed Recent Transactions and full searchable/filterable Transaction History
  - Automatic keyword-based transaction categorization (`Food and Dining`, `Travel`, `Subscriptions`, `Shopping`, `Bills & Utilities`, `Savings`, `Transfer`, `Income`)
  - Click any transaction to inspect metadata, edit its category, or update personal notes, plus a live Transaction Simulator modal
  - Automated anomaly/fraud flagging on unusually large transactions
- **Spending Overview & Financial Planning Insights**
  - Interactive `Chart.js` Doughnut and Bar charts filterable by Week, 30 Days, 90 Days, or Custom Date Range
  - Personalized insights for top spending categories, budget health, cash flow, and monthly savings pace
- **Budget Management & Savings Goals**
  - Create/update/delete monthly or custom category budgets with live progress bars and 80%/100% threshold alerts
  - Create savings goals with target deadlines and contribute directly from linked bank accounts
- **Payment Transfers**
  - Transfer funds by Recipient Email + Plaid Sharable ID with balance validation, fraud checks, and instant internal settlement

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Credentials
- **Primary Demo User**: `jaraso@gmail.com` / `FinSight@2025` (or click **Quick Sign In as Demo User** on `/sign-in`)
- **Second Demo Recipient**: `alex@finsight.app` / `FinSight@2025` (Sharable ID: `fs_citi_alex_4410`)

### Optional SMTP Email Setup (Forgot Password)
Copy `.env.local.example` to `.env.local` (already created at the project root) and fill in your SMTP credentials (for example, a Gmail App Password):
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM=FinSight Security <your-email@gmail.com>
```
When `SMTP_USER` and `SMTP_PASS` are configured, `/recover` emails the 6-digit verification code directly to the user's inbox; otherwise, it falls back to displaying a local recovery code in the UI.
