import AppShell from "@/components/layout/app-shell";
import { requireServerSession } from "@/lib/auth";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireServerSession();

  return <AppShell session={session}>{children}</AppShell>;
}
