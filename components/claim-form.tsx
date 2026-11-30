"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { createClaim } from "@/lib/actions/claims";
import { initialState } from "@/lib/types";
import FieldError from "@/components/field-error";
import SubmitButton from "@/components/submit-button";
import { btnPrimary, card, input, label } from "@/components/ui";

export default function ClaimForm({
  itemId,
  questions = [],
}: {
  itemId: number;
  questions?: { questionId: number; question: string }[];
}) {
  const [state, formAction] = useActionState(createClaim, initialState);
  const hasQuestions = questions.length > 0;

  return (
    <form action={formAction} className={`${card} space-y-3`}>
      <h2 className="text-base font-semibold text-zinc-900">Submit a claim</h2>

      {state.errors?._ && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.errors._}
        </p>
      )}

      <input type="hidden" name="itemId" value={itemId} />

      {hasQuestions && (
        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-500">
            Questions from the owner — answer each one
          </p>
          {questions.map((question, index) => (
            <div key={question.questionId}>
              <label
                htmlFor={`answer-${question.questionId}`}
                className={label}
              >
                {index + 1}. {question.question}
              </label>
              <textarea
                id={`answer-${question.questionId}`}
                name={`answer-${question.questionId}`}
                rows={2}
                maxLength={300}
                defaultValue={state.values?.[`answer-${question.questionId}`] ?? ""}
                placeholder="Your answer"
                className={`${input} mt-1`}
              />
              <FieldError
                message={state.errors?.[`answer-${question.questionId}`]}
              />
            </div>
          ))}
        </div>
      )}

      {!hasQuestions && (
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
      )}

      <div className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
        <p className="text-xs leading-5 text-zinc-600">
          The owner or an admin reviews your answer — approving it marks the item
          as claimed. Never send money or meet off campus.
        </p>
      </div>

      <SubmitButton className={btnPrimary} pendingText="Sending...">
        Send claim
      </SubmitButton>
    </form>
  );
}
