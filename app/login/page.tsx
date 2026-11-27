import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { getCurrentUser } from "@/lib/auth";
import { pageTitle } from "@/components/ui";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/items");

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div className="space-y-1">
        <h1 className={pageTitle}>Sign in</h1>
        <p className="text-sm text-neutral-500">
          Use your campus account to report, claim and review items.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
