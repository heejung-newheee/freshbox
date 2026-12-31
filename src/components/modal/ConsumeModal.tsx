import type { FoodItem } from "@/@types";
import { useState } from "react";
import { Button, Input } from "@/components/ui";

interface ConsumeModalProps {
  item: FoodItem;
  onClose: () => void;
  onConsume: (amount: number) => void;
}

export function ConsumeModal({ item, onClose, onConsume }: ConsumeModalProps) {
  const total = item.quantity ?? 1;
  const unit = item.unit ?? "개";
  const [amount, setAmount] = useState(1); // 0 = 입력칸이 비어 있음

  return (
    <div
      data-modal
      onClick={onClose}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[999]"
    >
      <div
        role="dialog"
        aria-label="소비할 수량"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl p-5 w-72 mx-4 shadow-2xl"
      >
        <div className="flex justify-between items-start gap-3">
          <div className="min-w-0">
            <div className="text-base font-bold text-gray-800">{item.name}</div>
            <div className="text-[12px] text-gray-400 mt-1">
              얼마나 소비했나요? (남은 수량 {total}
              {unit})
            </div>
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="w-6 h-6 flex items-center justify-center shrink-0 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors text-sm"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <Button
            variant="secondary"
            aria-label="수량 줄이기"
            className="w-9.5 px-0"
            disabled={amount <= 1}
            onClick={() => setAmount(amount - 1)}
          >
            −
          </Button>
          <Input
            aria-label="소비 수량"
            inputMode="numeric"
            pattern="[0-9]*"
            className="flex-1 min-w-0 text-center"
            value={amount === 0 ? "" : amount}
            onChange={(e) => {
              const n = parseInt(e.target.value.replace(/\D/g, ""));
              setAmount(isNaN(n) ? 0 : Math.min(n, total));
            }}
          />
          <Button
            variant="secondary"
            aria-label="수량 늘리기"
            className="w-9.5 px-0"
            disabled={amount >= total}
            onClick={() => setAmount(amount + 1)}
          >
            +
          </Button>
        </div>

        <div className="flex gap-2 mt-4">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => onConsume(total)}
          >
            전부 소비
          </Button>
          <Button
            className="flex-1"
            disabled={amount === 0}
            onClick={() => onConsume(amount)}
          >
            {amount || ""}
            {unit} 소비
          </Button>
        </div>
      </div>
    </div>
  );
}
