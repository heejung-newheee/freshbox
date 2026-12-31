import { create } from "zustand";
import type { FoodItem } from "@/@types";

interface ConsumeStore {
  target: FoodItem | null; // 소비할 수량을 고르는 중인 식품
  last: { item: FoodItem; amount: number } | null; // 방금 소비한 내역 (실행 취소용, item은 소비 전 상태)
  setTarget: (target: ConsumeStore["target"]) => void;
  setLast: (last: ConsumeStore["last"]) => void;
}

export const useConsumeStore = create<ConsumeStore>((set) => ({
  target: null,
  last: null,
  setTarget: (target) => set({ target }),
  setLast: (last) => set({ last }),
}));
