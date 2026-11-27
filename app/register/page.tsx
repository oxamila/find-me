import { redirect } from "next/navigation";
import RegisterForm from "@/components/register-form";
import { getCurrentUser } from "@/lib/auth";
import { pageTitle } from "@/components/ui";

export const metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/items");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="space-y-1">
        <h1 className={pageTitle}>Create account</h1>
        <p className="text-sm text-neutral-500">
          One account is enough to report an item and to claim items you find.
        </p>
      </div>
      <RegisterForm />
    </div>
  );
}
