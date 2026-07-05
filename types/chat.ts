export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type LeadPayload = {
  name?: string;
  phone: string;
  email?: string;
  service?: string;
  preferred_date?: string;
  message?: string;
};