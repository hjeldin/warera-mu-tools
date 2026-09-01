// PROTOTYPE — Dashboard UI layout variants. Throwaway. Do not merge to main.
// Three variants switchable via ?variant=A|B|C
// A: Card Grid — all stats visible per card
// B: Compact Table — dense rows, expandable drawer
// C: Master-Detail — sidebar roster + detail panel

import { DashboardVariants } from "./dashboard-variants";

export default async function PrototypeDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ variant?: string }>;
}) {
  const { variant } = await searchParams;
  return <DashboardVariants variant={variant} />;
}
