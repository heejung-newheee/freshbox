import { supabase } from "@/utils/supabase";
import type { FoodItem, Role } from "@/@types";
import { useAuthStore } from "@/stores/authStore";

// ─── helpers ─────────────────────────────────────────────────────────────────

function getStoreIds(): { userId: string; fridgeId: string } {
  const { user, fridgeId } = useAuthStore.getState();
  if (!user || !fridgeId) throw new Error("로그인이 필요합니다");
  return { userId: user.id, fridgeId };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalizeItem = (item: any): FoodItem => ({
  ...item,
  location:
    item.location === "냉장칸"
      ? "냉장"
      : item.location === "냉동칸"
        ? "냉동"
        : item.location,
  category:
    (
      {
        채소: "채소/과일",
        육류: "육류/달걀",
        두부: "두부/콩류",
        가공: "가공식품",
      } as Record<string, string>
    )[item.category as string] ?? item.category,
  zone: item.zone ? (item.zone as string).replace(/칸$/, "") : item.zone,
});

// ─── Food Items ───────────────────────────────────────────────────────────────

export const getFoodItems = async (): Promise<FoodItem[]> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("food_items")
    .select("*")
    .eq("fridge_id", fridgeId)
    .eq("consumed", false)
    .order("expiry", { ascending: true });

  if (error) throw error;
  return (data || []).map(normalizeItem);
};

export const getFrequentItems = async (): Promise<{ name: string; category: string; location: string; zone: string }[]> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("food_items")
    .select("name, category, location, zone")
    .eq("fridge_id", fridgeId);
  if (error) throw error;

  const counts = new Map<string, { category: string; location: string; zone: string; count: number }>();
  for (const item of data || []) {
    const existing = counts.get(item.name);
    if (existing) existing.count++;
    else counts.set(item.name, { category: item.category, location: item.location, zone: item.zone, count: 1 });
  }

  return [...counts.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 8)
    .map(([name, { category, location, zone }]) => ({ name, category, location, zone }));
};

export const addFoodItem = async (
  item: Omit<FoodItem, "id" | "consumed">,
): Promise<FoodItem | null> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("food_items")
    .insert([{
      ...item,
      consumed: false,
      fridge_id: fridgeId,
      created_at: new Date().toISOString(),
    }])
    .select();

  if (error) throw error;
  return data?.[0] ? normalizeItem(data[0]) : null;
};

// 일부만 소비하면 수량만 줄이고, 전부 소비하면 소비 처리 (수량은 기록으로 남김)
export const consumeFoodItem = async (item: FoodItem, amount: number): Promise<void> => {
  const remaining = (item.quantity ?? 1) - amount;
  const { error } = await supabase
    .from("food_items")
    .update(remaining > 0 ? { quantity: remaining } : { consumed: true })
    .eq("id", item.id);
  if (error) throw error;
};

// 소비 실행 취소: 소비 전 상태로 되돌림
export const undoConsumeFoodItem = async (item: FoodItem): Promise<void> => {
  const { error } = await supabase
    .from("food_items")
    .update({ consumed: false, quantity: item.quantity })
    .eq("id", item.id);
  if (error) throw error;
};

export const updateFoodItem = async (
  id: string,
  item: Omit<FoodItem, "id" | "consumed">,
): Promise<void> => {
  const { error } = await supabase
    .from("food_items")
    .update(item)
    .eq("id", id);
  if (error) throw error;
};

export const moveItemZone = async (
  id: string,
  location: import("@/@types").Location,
  zone: import("@/@types").Zone | undefined,
): Promise<void> => {
  const { error } = await supabase
    .from("food_items")
    .update({ location, zone: zone ?? null })
    .eq("id", id);
  if (error) throw error;
};

export const deleteFoodItem = async (id: string): Promise<void> => {
  const { error } = await supabase.from("food_items").delete().eq("id", id);
  if (error) throw error;
};

// ─── Fridge Settings ─────────────────────────────────────────────────────────

export interface FridgeSettings {
  use_zones: boolean;
  has_kimchi_fridge: boolean;
  has_room_temp: boolean;
  freezer_horizontal: boolean;
}

export const getFridgeSettings = async (): Promise<FridgeSettings> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("profiles")
    .select("use_zones, has_kimchi_fridge, has_room_temp, freezer_horizontal")
    .eq("id", fridgeId)
    .single();
  if (error) throw error;
  return {
    use_zones: data.use_zones ?? false,
    has_kimchi_fridge: data.has_kimchi_fridge ?? false,
    has_room_temp: data.has_room_temp ?? false,
    freezer_horizontal: data.freezer_horizontal ?? false,
  };
};

export const updateFridgeSettings = async (settings: Partial<FridgeSettings>): Promise<void> => {
  const { fridgeId } = getStoreIds();
  const { error } = await supabase.from("profiles").update(settings).eq("id", fridgeId);
  if (error) throw error;
};

// ─── Meal Notes ───────────────────────────────────────────────────────────────

export const getMealNotes = async (): Promise<string> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("profiles")
    .select("meal_notes")
    .eq("id", fridgeId)
    .single();
  if (error) throw error;
  return data.meal_notes ?? "";
};

export const updateMealNotes = async (notes: string): Promise<void> => {
  const { fridgeId } = getStoreIds();
  const { error } = await supabase
    .from("profiles")
    .update({ meal_notes: notes })
    .eq("id", fridgeId);
  if (error) throw error;
};

// ─── Fridge Owner ────────────────────────────────────────────────────────────

export interface FridgeOwnerInfo {
  id: string;
  email: string;
}

export const getFridgeOwnerInfo = async (): Promise<FridgeOwnerInfo> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("id", fridgeId)
    .single();
  if (error) throw error;
  return data as FridgeOwnerInfo;
};

// ─── Fridge Members ───────────────────────────────────────────────────────────

export interface FridgeMember {
  id: string;
  fridge_owner_id: string;
  member_email: string;
  member_id: string | null;
  role: Extract<Role, "editor" | "viewer">;
  created_at: string;
}

export const getFridgeMembers = async (): Promise<FridgeMember[]> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("fridge_members")
    .select("*")
    .eq("fridge_owner_id", fridgeId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data || []) as FridgeMember[];
};

export const inviteFridgeMember = async (
  email: string,
  role: Extract<Role, "editor" | "viewer">,
): Promise<void> => {
  const { fridgeId } = getStoreIds();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (!profile) throw new Error("FreshBox에 가입되지 않은 이메일입니다");

  const { data: existing } = await supabase
    .from("fridge_members")
    .select("id")
    .eq("fridge_owner_id", fridgeId)
    .eq("member_email", email)
    .maybeSingle();

  if (existing) throw new Error("이미 초대된 멤버입니다");

  const { error } = await supabase.rpc("invite_fridge_member", {
    p_fridge_id: fridgeId,
    p_member_email: email,
    p_member_id: profile.id,
    p_role: role,
  });

  if (error) throw error;

  await supabase.rpc("set_member_fridge", {
    p_member_id: profile.id,
    p_fridge_id: fridgeId,
  });

  await supabase.rpc("set_member_role", { p_member_id: profile.id, p_role: role });
};

export const updateMemberRole = async (
  id: string,
  role: Extract<Role, "editor" | "viewer">,
): Promise<void> => {
  const { data: row } = await supabase
    .from("fridge_members")
    .select("member_id")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("fridge_members").update({ role }).eq("id", id);
  if (error) throw error;

  if (row?.member_id) {
    await supabase.rpc("set_member_role", { p_member_id: row.member_id, p_role: role });
  }
};

export const removeFridgeMember = async (id: string): Promise<void> => {
  const { data: row } = await supabase
    .from("fridge_members")
    .select("member_id")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("fridge_members").delete().eq("id", id);
  if (error) throw error;

  if (row?.member_id) {
    await supabase.rpc("set_member_fridge", {
      p_member_id: row.member_id,
      p_fridge_id: row.member_id,
    });
  }
};

// ─── Shopping Items ───────────────────────────────────────────────────────────

export interface ShoppingItem {
  id: string;
  name: string;
  qty: string;
  checked: boolean;
}

export const getShoppingItems = async (): Promise<ShoppingItem[]> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("shopping_items")
    .select("id, name, qty, checked")
    .eq("fridge_id", fridgeId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []) as ShoppingItem[];
};

export const addShoppingItem = async (name: string, qty: string): Promise<ShoppingItem> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("shopping_items")
    .insert([{ fridge_id: fridgeId, name, qty, checked: false }])
    .select("id, name, qty, checked")
    .single();
  if (error) throw error;
  return data as ShoppingItem;
};

export const toggleShoppingItem = async (id: string, checked: boolean): Promise<void> => {
  const { error } = await supabase.from("shopping_items").update({ checked }).eq("id", id);
  if (error) throw error;
};

export const updateShoppingItemName = async (id: string, name: string): Promise<void> => {
  const { error } = await supabase.from("shopping_items").update({ name }).eq("id", id);
  if (error) throw error;
};

export const deleteShoppingItem = async (id: string): Promise<void> => {
  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) throw error;
};

export const clearCheckedShoppingItems = async (): Promise<void> => {
  const { fridgeId } = getStoreIds();
  const { error } = await supabase
    .from("shopping_items")
    .delete()
    .eq("fridge_id", fridgeId)
    .eq("checked", true);
  if (error) throw error;
};

// ─── Recipe Recommendations (TheMealDB) ──────────────────────────────────────

export interface RecipeRecommendation {
  name: string;
  koreanName: string;
  ingredients: string;
  area: string;
  thumbnail: string;
  instructions: string;
  youtube: string;
  fullIngredients: { ingredient: string; measure: string }[];
}

async function translate(text: string, from: string, to: string): Promise<string> {
  try {
    const res = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`,
    );
    const data = await res.json();
    return data.responseData?.translatedText ?? text;
  } catch {
    return text;
  }
}

async function translateLong(text: string): Promise<string> {
  const paragraphs = text.split(/\r?\n+/).filter(Boolean);
  const chunks: string[] = [];
  for (const para of paragraphs) {
    if (para.length <= 450) {
      chunks.push(para);
    } else {
      const sub = para.match(/.{1,450}(?:\s|$)/g) ?? [para];
      chunks.push(...sub.map((s) => s.trim()));
    }
  }
  const translated = await Promise.all(chunks.map((c) => translate(c, "en", "ko")));
  return translated.join("\n");
}

export const getRecipeRecommendations = async (
  ingredients: string[],
): Promise<RecipeRecommendation[]> => {
  if (ingredients.length === 0) return [];

  const englishIngredient = await translate(ingredients[0], "ko", "en");

  const searchRes = await fetch(
    `https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(englishIngredient)}`,
  );
  const searchData = await searchRes.json();
  const meals: { idMeal: string; strMeal: string; strMealThumb: string }[] =
    searchData.meals ?? [];

  if (meals.length === 0) return [];

  const shuffled = [...meals].sort(() => Math.random() - 0.5).slice(0, 3);

  const details = await Promise.all(
    shuffled.map(async (m) => {
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${m.idMeal}`);
      const d = await res.json();
      return d.meals?.[0] ?? null;
    }),
  );

  return Promise.all(
    details.filter(Boolean).map(async (d) => {
      const fullIngredients: { ingredient: string; measure: string }[] = [];
      for (let i = 1; i <= 20; i++) {
        const ing = d[`strIngredient${i}`]?.trim();
        const mea = d[`strMeasure${i}`]?.trim();
        if (ing) fullIngredients.push({ ingredient: ing, measure: mea ?? "" });
      }
      const top5 = fullIngredients.slice(0, 5).map((x) => x.ingredient);
      const allIngNames = fullIngredients.map((x) => x.ingredient).join(", ");
      const [koreanName, koreanIngredients, koreanArea, koreanInstructions, translatedIngNames] =
        await Promise.all([
          translate(d.strMeal, "en", "ko"),
          translate(top5.join(", "), "en", "ko"),
          d.strArea ? translate(d.strArea, "en", "ko") : Promise.resolve(""),
          d.strInstructions ? translateLong(d.strInstructions) : Promise.resolve(""),
          allIngNames ? translate(allIngNames, "en", "ko") : Promise.resolve(""),
        ]);
      const koreanIngNames = translatedIngNames.split(/,\s*/);
      const koreanFullIngredients = fullIngredients.map((item, i) => ({
        ingredient: koreanIngNames[i]?.trim() || item.ingredient,
        measure: item.measure,
      }));
      return {
        name: d.strMeal,
        koreanName,
        ingredients: koreanIngredients,
        area: koreanArea,
        thumbnail: d.strMealThumb ?? "",
        instructions: koreanInstructions,
        youtube: d.strYoutube ?? "",
        fullIngredients: koreanFullIngredients,
      };
    }),
  );
};

// ─── Meal Plans ───────────────────────────────────────────────────────────────

export type MealType = "b" | "l" | "d";

export interface MealPlanRow {
  day: number;       // 0=Mon … 6=Sun
  meal_type: MealType;
  meal_name: string;
  ingredients: string;
}

export const getMealPlans = async (weekStart: string): Promise<MealPlanRow[]> => {
  const { fridgeId } = getStoreIds();
  const { data, error } = await supabase
    .from("meal_plans")
    .select("day, meal_type, meal_name, ingredients")
    .eq("fridge_id", fridgeId)
    .eq("week_start", weekStart);
  if (error) throw error;
  return (data || []) as MealPlanRow[];
};

export const upsertMealPlan = async (
  weekStart: string,
  day: number,
  mealType: MealType,
  mealName: string,
  ingredients = "",
): Promise<void> => {
  const { fridgeId } = getStoreIds();
  const { error } = await supabase.from("meal_plans").upsert(
    { fridge_id: fridgeId, week_start: weekStart, day, meal_type: mealType, meal_name: mealName, ingredients },
    { onConflict: "fridge_id,week_start,day,meal_type" },
  );
  if (error) throw error;
};

export const deleteMealPlan = async (
  weekStart: string,
  day: number,
  mealType: MealType,
): Promise<void> => {
  const { fridgeId } = getStoreIds();
  const { error } = await supabase
    .from("meal_plans")
    .delete()
    .eq("fridge_id", fridgeId)
    .eq("week_start", weekStart)
    .eq("day", day)
    .eq("meal_type", mealType);
  if (error) throw error;
};

// ─── Notifications ────────────────────────────────────────────────────────────

export interface AppNotification {
  id: string;
  stage: "d3" | "d1" | "d0";
  created_at: string;
  food_item: { name: string; expiry: string };
}

// 임박 식품 알림 생성 후 미확인 알림 조회
export const getNotifications = async (): Promise<AppNotification[]> => {
  await supabase.rpc("generate_my_notifications");
  const { data, error } = await supabase
    .from("notifications")
    .select("id, stage, created_at, food_item:food_items!inner(name, expiry, consumed)")
    .is("read_at", null)
    .eq("food_item.consumed", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as AppNotification[];
};

export const markNotificationsRead = async (ids: string[]): Promise<void> => {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .in("id", ids);
  if (error) throw error;
};

// ─── Push Subscriptions ───────────────────────────────────────────────────────

export const savePushSubscription = async (sub: PushSubscriptionJSON): Promise<void> => {
  const { userId } = getStoreIds();
  const { error } = await supabase.from("push_subscriptions").upsert(
    { user_id: userId, endpoint: sub.endpoint, p256dh: sub.keys!.p256dh, auth: sub.keys!.auth },
    { onConflict: "endpoint" },
  );
  if (error) throw error;
};

export const deletePushSubscription = async (endpoint: string): Promise<void> => {
  const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw error;
};

// ─── My Profile ───────────────────────────────────────────────────────────────
// 이름·닉네임·표시 선택·사진은 Supabase Auth user_metadata 에 저장

export interface ProfileMeta {
  name?: string;
  nickname?: string;
  display_pref?: "name" | "nickname";
  avatar_url?: string;
}

export const updateMyProfile = async (meta: ProfileMeta) => {
  const { data, error } = await supabase.auth.updateUser({ data: meta });
  if (error) throw error;
  return data.user;
};

export const changePassword = async (password: string): Promise<void> => {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
};

export const uploadAvatar = async (file: File): Promise<string> => {
  const { userId } = getStoreIds();
  const path = `${userId}/avatar`;
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  // 같은 경로에 덮어쓰므로 캐시 무효화용 쿼리 추가
  return `${data.publicUrl}?t=${Date.now()}`;
};
