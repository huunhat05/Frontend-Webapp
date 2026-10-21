"use client";

// Câu hỏi chờ điền sẵn vào ô chat AI Coach (port coachDraftProvider): thẻ nhận
// xét ở Home đặt, màn Coach đọc rồi xoá.

import { create } from "zustand";

interface CoachDraftState {
  draft: string | null;
  setDraft: (draft: string | null) => void;
}

export const useCoachDraft = create<CoachDraftState>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
}));
