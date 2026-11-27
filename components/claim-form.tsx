"use client";

import { useActionState } from "react";
import { createClaim } from "@/lib/actions/claims";
import { initialState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label } from "@/components/ui";

export default function ClaimForm({ itemId }: { itemId: number }) {
  const [state, formAction] = useActionState(createClaim, initialState);

  return (
    <form action={formAction} className={`${card} space-y-3`}>
      <h2 className="text-base font-semibold text-neutral-900">Submit a claim</h2>

      {state.errors?._ && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.errors._}
        </p>
      )}

      <input type="hidden" name="itemId" value={itemId} />

      <div>
        <label htmlFor="proofAnswer" className={label}>
          Verification answer
        </label>
        <textarea
          id="proofAnswer"
          name="proofAnswer"
          rows={3}
          required
          maxLength={300}
          defaultValue={state.values?.proofAnswer ?? ""}
          placeholder="Describe a detail only the real owner would know"
          className={input}
        />
        <FieldError message={state.errors?.proofAnswer} />
      </div>

      <p className="text-xs text-neutral-500">
        The owner or an admin reviews your answer. Approving it marks the item as claimed.
      </p>

      <SubmitButton className={btnPrimary} pendingText="Sending...">
        Send claim
      </SubmitButton>
    </form>
  );
}
