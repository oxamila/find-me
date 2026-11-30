import { sendMessage } from "@/lib/actions/messages";
import type { MessageRow } from "@/lib/data";
import SubmitButton from "@/components/submit-button";
import { btnSecondary, input } from "@/components/ui";

// The conversation for one claim. Rendered for the claimant and for the
// owner/admin reviewing the claim — never for anyone else (the page only
// mounts it in those two branches, and sendMessage re-checks server-side).
export default function MessageThread({
  claimId,
  messages,
  currentUserId,
  canPost,
}: {
  claimId: number;
  messages: MessageRow[];
  currentUserId: number | null;
  canPost: boolean;
}) {
  return (
    <div className="mt-3 space-y-3">
      <p className="text-xs font-medium text-zinc-500">
        In-app conversation — stays here so nobody has to share a phone number
      </p>

      {messages.length === 0 ? (
        <p className="text-xs text-zinc-400">No messages yet.</p>
      ) : (
        <ul className="space-y-2">
          {messages.map((message) => {
            const mine = message.senderId === currentUserId;
            return (
              <li
                key={message.messageId}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 ${
                    mine ? "bg-zinc-900" : "border border-zinc-200 bg-zinc-50"
                  }`}
                >
                  <p
                    className={`text-xs ${mine ? "text-zinc-400" : "text-zinc-500"}`}
                  >
                    {mine ? "You" : message.senderName} · {message.sentAt} UTC
                  </p>
                  <p
                    className={`mt-1 whitespace-pre-line text-sm ${
                      mine ? "text-zinc-100" : "text-zinc-700"
                    }`}
                  >
                    {message.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canPost && (
        <form action={sendMessage} className="space-y-2">
          <input type="hidden" name="claimId" value={claimId} />
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-600">
            Agree to hand over in a public campus place — never pay a deposit or
            a &quot;delivery fee&quot;.
          </p>
          <textarea
            name="body"
            rows={2}
            required
            maxLength={2000}
            placeholder="Write a message..."
            className={input}
          />
          <SubmitButton className={btnSecondary} pendingText="Sending...">
            Send message
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
