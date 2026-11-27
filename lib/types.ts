export type Role = "student" | "staff" | "admin";
export type ReportType = "lost" | "found";
export type ItemStatus = "open" | "claimed" | "returned";
export type ClaimStatus = "pending" | "approved" | "rejected";

export type ActionState = {
  errors?: Record<string, string>;
  values?: Record<string, string>;
  message?: string;
};

export const initialState: ActionState = {};
