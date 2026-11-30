import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { TwoFactorSetup } from "./setup";

export const dynamic = "force-dynamic";

export default async function TwoFactorSetupPage() {
  const session = await requireSession({ allowWithout2fa: true });
  if (session.user.twoFactorEnabled) redirect("/");
  return <TwoFactorSetup />;
}
