// Coach chat.
import { bool, num, str, arr, type Json } from "./common";

export interface CoachMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  failed?: boolean;
  pending?: boolean;
}

export const parseCoachMessage = (j: Json): CoachMessage => ({
  id: str(j.id),
  role: j.role === "USER" ? "USER" : "ASSISTANT",
  content: str(j.content),
  createdAt: str(j.createdAt) || new Date().toISOString(),
});

export interface CoachMessagesPage {
  items: CoachMessage[];
  hasMore: boolean;
  remainingToday: number;
  dailyLimit: number;
  historyLocked: boolean;
}

export const parseCoachPage = (j: Json): CoachMessagesPage => ({
  items: arr(j.items).map(parseCoachMessage),
  hasMore: bool(j.hasMore),
  remainingToday: num(j.remainingToday),
  dailyLimit: num(j.dailyLimit),
  historyLocked: bool(j.historyLocked),
});

export interface SendCoachMessageResult {
  userMessage: CoachMessage;
  assistantMessage: CoachMessage;
  remainingToday: number;
}
