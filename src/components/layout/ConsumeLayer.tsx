import { useEffect } from "react";
import { XIcon } from "@/assets/icons";
import { ConsumeModal } from "@/components/modal";
import { useConsumeItem, useUndoConsume } from "@/hooks/useFoodItems";
import { useConsumeStore } from "@/stores/consumeStore";

const UNDO_MS = 5000;

// 소비 수량 선택 모달 + 실행 취소 토스트. 어느 페이지에서 소비하든 여기서 표시
export function ConsumeLayer() {
  const { target, last, setTarget, setLast } = useConsumeStore();
  const consume = useConsumeItem();
  const undo = useUndoConsume();

  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setLast(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [last, setLast]);

  return (
    <>
      {target && (
        <ConsumeModal
          item={target}
          onClose={() => setTarget(null)}
          onConsume={(amount) => {
            consume.mutate({ item: target, amount });
            setTarget(null);
          }}
        />
      )}

      {last && (
        <div
          role="status"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+138px)] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[92vw] pl-4 pr-2 py-1.5 rounded-xl shadow-lg bg-stone-800 text-white text-[13px] font-semibold flex items-center gap-2"
        >
          <span className="truncate">
            {last.item.name} {last.amount}
            {last.item.unit ?? "개"} 소비했어요
          </span>
          <button
            type="button"
            onClick={() => {
              undo.mutate(last.item);
              setLast(null);
            }}
            className="shrink-0 px-2 py-1.5 rounded-lg text-emerald-300 hover:bg-white/10 transition-colors cursor-pointer"
          >
            실행 취소
          </button>
          <button
            type="button"
            aria-label="닫기"
            onClick={() => setLast(null)}
            className="w-7 h-7 -ml-1 shrink-0 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <XIcon s={14} />
          </button>
        </div>
      )}
    </>
  );
}
