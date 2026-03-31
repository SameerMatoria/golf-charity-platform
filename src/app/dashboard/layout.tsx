import DashboardShell from "@/components/layout/dashboard-shell";

export const metadata = {
  title: "Dashboard | GolfGives",
  description: "Manage your scores, draws, and charitable giving.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
