"use client";

import React from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import { BankAccount, CurrencyCode } from "@/types";
import { getCurrencyInfo } from "@/lib/utils";

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = ["#7c3aed", "#3b82f6", "#10b981", "#ec4899", "#f59e0b", "#6366f1"];

export function DoughnutChart({
  accounts,
  currency = "INR",
}: {
  accounts: BankAccount[];
  currency?: CurrencyCode;
}) {
  const balances = accounts.map((a) => Math.max(0, a.currentBalance));
  const hasBalance = balances.some((b) => b > 0);
  const { symbol } = getCurrencyInfo(currency);

  const data = {
    labels: accounts.map((a) => a.accountName),
    datasets: [
      {
        label: `Balance (${symbol})`,
        data: hasBalance ? balances : [1],
        backgroundColor: hasBalance
          ? accounts.map((_, idx) => PALETTE[idx % PALETTE.length])
          : ["#e2e8f0"],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="h-[110px] w-[110px] shrink-0">
      <Doughnut
        data={data}
        options={{
          cutout: "66%",
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: hasBalance,
            },
          },
          maintainAspectRatio: true,
        }}
      />
    </div>
  );
}
