import { redirect } from "next/navigation";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { buildDashboardPayload } from "@/lib/dashboardData";
import { FinSightApp } from "@/components/FinSightApp";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    redirect("/sign-in");
  }

  const initialData = buildDashboardPayload(user);
  return <FinSightApp initialData={initialData} />;
}
