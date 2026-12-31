import { CATEGORIES, CAT_HEX } from "@/constants/constants";
import {
  useConsumeItem,
  useFoodItems,
  useRequestConsume,
} from "@/hooks/useFoodItems";
import { ddayMeta, getDday } from "@/utils/utils";
import { useNavigate } from "react-router-dom";
import { useMealNotes, useUpdateMealNotes } from "@/hooks/useMealNotes";
import {
  useShoppingItems,
  useAddShoppingItem,
  useToggleShoppingItem,
  useDeleteShoppingItem,
  useUpdateShoppingItemName,
} from "@/hooks/useShoppingItems";
import { useAuthStore } from "@/stores/authStore";
import { useState } from "react";
import { Button, Input } from "@/components/ui";
import { PlusIcon, XIcon } from "@/assets/icons";

export function Dashboard() {
  const { items } = useFoodItems();
  const consumeMutation = useConsumeItem();
  const onConsume = useRequestConsume();
  const role = useAuthStore((s) => s.role);
  const canEdit = role === "owner" || role === "editor";
  const navigate = useNavigate();
  const { data: notes = "" } = useMealNotes();
  const updateNotes = useUpdateMealNotes();
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const notesValue = notesDraft ?? notes;
  const handleNotesSave = () => {
    if (notesDraft !== null) {
      updateNotes.mutate(notesDraft);
      setNotesDraft(null);
    }
  };

  const { data: shopping = [] } = useShoppingItems();
  const addShoppingItem = useAddShoppingItem();
  const toggleShoppingItem = useToggleShoppingItem();
  const deleteShoppingItem = useDeleteShoppingItem();
  const [newShoppingName, setNewShoppingName] = useState("");
  const updateShoppingItemName = useUpdateShoppingItemName();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const commitEdit = (id: string, prevName: string) => {
    const name = editDraft.trim();
    setEditingId(null);
    if (name && name !== prevName) updateShoppingItemName.mutate({ id, name });
  };
  const active = items.filter((i) => !i.consumed);
  const urgentItems = active
    .filter((i) => getDday(i.expiry) >= 0 && getDday(i.expiry) <= 3)
    .sort((a, b) => getDday(a.expiry) - getDday(b.expiry));
  const expiredItems = active
    .filter((i) => getDday(i.expiry) < 0)
    .sort((a, b) => getDday(a.expiry) - getDday(b.expiry));
  const expiredCount = expiredItems.length;

  const catCounts = CATEGORIES.map((cat) => ({
    cat,
    count: active.filter((i) => i.category === cat).length,
  })).filter((c) => c.count > 0);
  const maxCat = Math.max(...catCounts.map((c) => c.count), 1);

  const stats = [
    {
      icon: "🛒",
      value: active.length,
      label: "전체 재고",
      sub: "보관 중인 식품",
      bg: "bg-green-50",
    },
    {
      icon: "⚠️",
      value: urgentItems.length,
      label: "임박 (3일 이내)",
      sub: "빠른 소비 필요",
      bg: "bg-amber-50",
    },
    {
      icon: "🗑️",
      value: expiredCount,
      label: "유통 만료",
      sub: "폐기 필요",
      bg: "bg-red-50",
    },
  ];

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      {/* Alert Banner */}
      {urgentItems.length > 0 && (
        <div className="px-3 py-3 md:px-4 md:py-3.5 bg-amber-50 rounded-xl border border-amber-200 flex items-center gap-2.5">
          <span className="text-lg">⚠️</span>
          <span className="text-[13px] text-amber-800">
            <strong>유통기한 임박 알림</strong>{" "}
            {urgentItems
              .slice(0, 3)
              .map((i) => i.name)
              .join(", ")}{" "}
            등 {urgentItems.length}개 식품을 먼저 소비하세요.
          </span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5 md:gap-3.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white border border-gray-200 rounded-xl p-3 md:p-5 flex md:block items-center gap-3"
          >
            <div
              className={`w-9 h-9 md:w-[38px] md:h-[38px] rounded-xl ${s.bg} flex items-center justify-center text-base md:text-lg md:mb-3 shrink-0`}
            >
              {s.icon}
            </div>
            <div className="min-w-0">
              <div className="text-[22px] md:text-[30px] font-black text-stone-900 leading-none">
                {s.value}
              </div>
              <div className="text-[11px] md:text-[12px] text-gray-700 mt-1 font-semibold truncate">
                {s.label}
              </div>
              <div className="text-[10px] md:text-[11px] text-gray-400 mt-0.5 hidden md:block">
                {s.sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Grid: urgent + expired */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {/* Urgent Foods */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-bold">🔥 임박 식품</h3>
            {urgentItems.length > 0 && (
              <span className="bg-amber-100 text-amber-600 text-[11px] font-bold px-2 py-0.5 rounded-full">
                {urgentItems.length}개
              </span>
            )}
          </div>
          {urgentItems.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-[12px]">
              임박한 식품이 없습니다 🎉
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {urgentItems.slice(0, 5).map((item) => {
                const d = getDday(item.expiry);
                const m = ddayMeta(d);
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 bg-gray-50 rounded-xl"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 inline-block"
                      style={{ background: m.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold text-stone-900">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {item.location} · {item.zone ? `${item.zone}칸` : ""} ·{" "}
                        {item.expiry}
                      </div>
                    </div>
                    <span
                      className="text-[11px] font-bold rounded-full px-2 py-0.5 shrink-0 border"
                      style={{
                        color: m.color,
                        background: m.bg,
                        borderColor: m.border,
                      }}
                    >
                      {m.label}
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => onConsume(item)}
                        className="w-7 h-7 rounded-lg border border-emerald-100 bg-emerald-50 flex items-center justify-center cursor-pointer shrink-0 hover:bg-emerald-100 transition-colors"
                      >
                        <span className="text-emerald-500 font-black text-[13px]">
                          ✓
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expired Foods */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[14px] font-bold">🗑️ 만료 식품</h3>
            {expiredItems.length > 0 && (
              <span className="bg-red-100 text-red-500 text-[11px] font-bold px-2 py-0.5 rounded-full">
                {expiredItems.length}개
              </span>
            )}
          </div>
          {expiredItems.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-[12px]">
              만료된 식품이 없습니다 ✅
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {expiredItems.slice(0, 5).map((item) => {
                const d = getDday(item.expiry);
                const m = ddayMeta(d);
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 bg-gray-50 rounded-xl"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0 inline-block"
                      style={{ background: m.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold text-stone-900">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        {item.location} · {item.zone ? `${item.zone}칸` : ""} ·{" "}
                        {item.expiry}
                      </div>
                    </div>
                    <span
                      className="text-[11px] font-bold rounded-full px-2 py-0.5 shrink-0 border"
                      style={{
                        color: m.color,
                        background: m.bg,
                        borderColor: m.border,
                      }}
                    >
                      {Math.abs(d)}일 초과
                    </span>
                    {canEdit && (
                      <button
                        onClick={() =>
                          // 만료 식품은 남은 수량을 한 번에 정리
                          consumeMutation.mutate({
                            item,
                            amount: item.quantity ?? 1,
                          })
                        }
                        className="w-7 h-7 rounded-lg border border-red-100 bg-red-50 flex items-center justify-center cursor-pointer shrink-0 hover:bg-red-100 transition-colors"
                      >
                        <span className="text-red-400 font-black text-[13px]">
                          ✕
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Shopping + Notes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {/* 장보기 목록 */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-[14px] font-bold">🛒 장보기 목록</h3>
            {shopping.filter((s) => !s.checked).length > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600">
                {shopping.filter((s) => !s.checked).length}개 남음
              </span>
            )}
          </div>
          <div className="flex flex-col gap-1 flex-1">
            {shopping.length === 0 ? (
              <p className="text-[12px] text-gray-300 py-2">항목이 없습니다</p>
            ) : (
              shopping.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 px-1 py-1.5 rounded-lg hover:bg-gray-50 group"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    disabled={!canEdit}
                    onChange={() =>
                      toggleShoppingItem.mutate({
                        id: item.id,
                        checked: !item.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-500 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                  {editingId === item.id ? (
                    <input
                      autoFocus
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={() => commitEdit(item.id, item.name)}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === "Enter") commitEdit(item.id, item.name);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="text-[13px] flex-1 min-w-0 bg-transparent text-gray-700 outline-none border-b border-emerald-400"
                    />
                  ) : (
                    <span
                      onClick={() => {
                        if (!canEdit) return;
                        setEditingId(item.id);
                        setEditDraft(item.name);
                      }}
                      className={`text-[13px] flex-1 ${canEdit ? "cursor-text" : ""} ${item.checked ? "line-through text-gray-300" : "text-gray-700"}`}
                    >
                      {item.name}
                    </span>
                  )}
                  {canEdit && (
                    <button
                      onClick={() => deleteShoppingItem.mutate(item.id)}
                      aria-label="삭제"
                      className="w-6 h-6 mr-1 rounded-md flex items-center justify-center shrink-0 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"
                    >
                      <XIcon s={14} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          {canEdit && (
            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
              <Input
                value={newShoppingName}
                onChange={(e) => setNewShoppingName(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.nativeEvent.isComposing &&
                    newShoppingName.trim()
                  ) {
                    addShoppingItem.mutate({
                      name: newShoppingName.trim(),
                      qty: "",
                    });
                    setNewShoppingName("");
                  }
                }}
                placeholder="항목 추가..."
                size="sm"
                className="flex-1"
              />
              <Button
                aria-label="항목 추가"
                size="sm"
                className="w-8 px-0"
                onClick={() => {
                  if (!newShoppingName.trim()) return;
                  addShoppingItem.mutate({
                    name: newShoppingName.trim(),
                    qty: "",
                  });
                  setNewShoppingName("");
                }}
              >
                <PlusIcon s={16} />
              </Button>
            </div>
          )}
        </div>

        {/* 메모 */}
        <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-5 flex flex-col">
          <h3 className="text-[14px] font-bold mb-3.5">📝 메모</h3>
          <div className="relative flex-1">
            <textarea
              value={notesValue}
              readOnly={!canEdit}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={handleNotesSave}
              placeholder="메모를 입력하세요..."
              className="w-full resize-none text-[13px] text-gray-700 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-300 bg-gray-50 min-h-36 leading-relaxed block"
            />
            {updateNotes.isPending && (
              <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 pointer-events-none">
                <div className="w-3 h-3 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-[11px] text-emerald-400 font-medium">
                  저장 중
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-3 md:p-5">
        <h3 className="text-[14px] font-bold mb-4">카테고리 현황</h3>
        {catCounts.length === 0 ? (
          <div className="text-center py-6 text-gray-400 text-[12px]">
            식품이 없습니다
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {catCounts.map(({ cat, count }) => {
              const hex = CAT_HEX[cat] ?? "#94a3b8";
              const pct = Math.round((count / maxCat) * 100);
              return (
                <div
                  key={cat}
                  onClick={() => navigate("/inventory")}
                  className="cursor-pointer group"
                >
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[13px] font-semibold text-gray-700 group-hover:text-stone-900">
                      {cat}
                    </span>
                    <span
                      className="text-[13px] font-bold"
                      style={{ color: hex }}
                    >
                      {count}개
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{ width: `${pct}%`, background: hex }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
