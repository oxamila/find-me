"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/lib/actions/auth";
import { initialState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label } from "@/components/ui";

export default function LoginForm() {
  const [state, formAction] = useActionState(login, initialState);

  return (
    <form action={formAction} className={`${card} space-y-4`}>
      {state.errors?._ && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.errors._}
        </p>
      )}

      <div>
        <label htmlFor="email" className={label}>
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.values?.email ?? ""}
          className={input}
        />
        <FieldError message={state.errors?.email} />
      </div>

      <div>
        <label htmlFor="password" className={label}>
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={input}
        />
        <FieldError message={state.errors?.password} />
      </div>

      <SubmitButton className={btnPrimary} pendingText="Signing in...">
        Sign in
      </SubmitButton>

      <p className="text-sm text-zinc-500">
        No account yet?{" "}
        <Link href="/register" className="font-medium text-zinc-900 underline-offset-4 hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}
