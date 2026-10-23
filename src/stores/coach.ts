"use client";

// Trạng thái chat AI Coach — port CoachChatNotifier (coach_provider.dart).
// Tin nhắn sắp xếp CŨ → MỚI, gồm cả bubble optimistic (pending) / gửi lỗi (failed).

import { create } from "zustand";
import { coachApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage } from "@/lib/api/client";
import type { CoachMessage } from "@/lib/api/models";

const PAGE_LIMIT = 30;

type Status = "loading" | "error" | "ready";

interface CoachState {
  status: Status;
  error: string | null;
  messages: CoachMessage[];
  hasMore: boolean;
  loadingMore: boolean;
  /** true khi đang chờ phản hồi AI (hiện typing indicator). */
  sending: boolean;
  remainingToday: number;
  dailyLimit: number;
  /** true khi tin cũ hơn bị ẩn do gói Free. */
  historyLocked: boolean;
  /** Nội dung câu trả lời AI mới nhất (cho vùng aria-live), chỉ đặt sau khi gửi thành công. */
  lastReply: string;

  /** Tải trang tin mới nhất (hiện loading) — như build() của notifier. */
  load: () => Promise<void>;
  /** Vào lại tab: đã có lịch sử thì giữ nguyên trên màn và tải mới ngầm; chưa có thì load(). */
  refresh: () => Promise<void>;
  /** Xoá sạch (đăng xuất) để tài khoản sau không thấy chat của tài khoản trước. */
  reset: () => void;
  /** Tải trước ngầm (khung tab vừa mở): chỉ khi chưa có dữ liệu và chưa có lượt tải nào đang chạy. */
  preload: () => void;
  /** Tải thêm tin cũ hơn (cuộn lên) — prepend vào đầu danh sách. */
  loadMore: () => Promise<void>;
  /** Trả về true nếu bị chặn vì hết lượt hôm nay (UI mở paywall). */
  send: (content: string) => Promise<boolean>;
  retry: (failed: CoachMessage) => Promise<boolean>;
  clearHistory: () => Promise<void>;
  /** Tải lại ngầm khi gói thay đổi; giữ bubble đang gửi/lỗi, lỗi mạng giữ state cũ. */
  reloadAfterPlanChange: () => Promise<void>;
}

let localIdSeq = 0;
const nextLocalId = () => `local-${Date.now()}-${localIdSeq++}`;
/** Chống kết quả load() cũ ghi đè load() mới hơn. */
let loadGen = 0;
let loadInFlight = false;

export const useCoach = create<CoachState>((set, get) => ({
  status: "loading",
  error: null,
  messages: [],
  hasMore: false,
  loadingMore: false,
  sending: false,
  remainingToday: 0,
  dailyLimit: 0,
  historyLocked: false,
  lastReply: "",

  async load() {
    const gen = ++loadGen;
    set({
      status: "loading",
      error: null,
      messages: [],
      hasMore: false,
      loadingMore: false,
      sending: false,
      lastReply: "",
    });
    loadInFlight = true;
    try {
      const page = await coachApi.messages(undefined, PAGE_LIMIT);
      if (gen !== loadGen) return;
      set({
        status: "ready",
        messages: page.items,
        hasMore: page.hasMore,
        remainingToday: page.remainingToday,
        dailyLimit: page.dailyLimit,
        historyLocked: page.historyLocked,
      });
    } catch (e) {
      if (gen !== loadGen) return;
      set({ status: "error", error: errorMessage(e, "Không tải được lịch sử trò chuyện.") });
    } finally {
      if (gen === loadGen) loadInFlight = false;
    }
  },

  preload() {
    const cur = get();
    if (!loadInFlight && cur.status === "loading" && cur.messages.length === 0) void get().load();
  },

  refresh() {
    if (loadInFlight) return Promise.resolve(); // preload đang tải rồi
    const cur = get();
    if (cur.status === "ready" && cur.messages.length > 0) return get().reloadAfterPlanChange();
    return get().load();
  },

  reset() {
    loadGen++;
    loadInFlight = false;
    set({ status: "loading", error: null, messages: [], hasMore: false, loadingMore: false, sending: false, lastReply: "" });
  },

  async loadMore() {
    const cur = get();
    if (cur.status !== "ready" || !cur.hasMore || cur.loadingMore || cur.messages.length === 0) return;
    set({ loadingMore: true });
    try {
      const oldestId = cur.messages[0].id;
      const page = await coachApi.messages(oldestId, PAGE_LIMIT);
      set((s) => ({
        messages: [...page.items, ...s.messages],
        hasMore: page.hasMore,
        historyLocked: page.historyLocked,
        loadingMore: false,
      }));
    } catch {
      set({ loadingMore: false });
    }
  },

  async send(content) {
    const trimmed = content.trim();
    if (!trimmed) return false;
    const cur = get();
    if (cur.status !== "ready" || cur.sending) return false;
    if (cur.remainingToday <= 0) return true;

    const localId = nextLocalId();
    const optimistic: CoachMessage = {
      id: localId,
      role: "USER",
      content: trimmed,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    set({ messages: [...cur.messages, optimistic], sending: true });

    const markFailed = (limitExceeded: boolean) =>
      set((s) => ({
        messages: s.messages.map((m) => (m.id === localId ? { ...m, pending: false, failed: true } : m)),
        sending: false,
        remainingToday: limitExceeded ? 0 : s.remainingToday,
      }));

    try {
      const result = await coachApi.send(trimmed);
      set((s) => ({
        messages: [...s.messages.filter((m) => m.id !== localId), result.userMessage, result.assistantMessage],
        sending: false,
        remainingToday: result.remainingToday,
        lastReply: result.assistantMessage.content,
      }));
      return false;
    } catch (e) {
      const limited = e instanceof ApiError && e.code === "ai_coach_limit_exceeded";
      markFailed(limited);
      return limited;
    }
  },

  async retry(failed) {
    set((s) => ({ messages: s.messages.filter((m) => m.id !== failed.id) }));
    return get().send(failed.content);
  },

  async clearHistory() {
    await coachApi.clear();
    set({ messages: [], hasMore: false });
  },

  async reloadAfterPlanChange() {
    try {
      const page = await coachApi.messages(undefined, PAGE_LIMIT);
      const latest = get();
      if (latest.status !== "ready") return;
      const local = latest.messages.filter((m) => m.pending || m.failed);
      set({
        messages: [...page.items, ...local],
        hasMore: page.hasMore,
        loadingMore: false,
        remainingToday: page.remainingToday,
        dailyLimit: page.dailyLimit,
        historyLocked: page.historyLocked,
      });
    } catch {
      /* giữ state cũ */
    }
  },
}));
