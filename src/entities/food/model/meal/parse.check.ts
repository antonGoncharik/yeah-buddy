import {
  parseMealItem,
  parseMealTemplateDetail,
  parseMealTemplateItemView,
  readMealItemsPayload,
} from "./parse";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const food = {
  id: "food-1",
  user_id: "u",
  name: "Творог",
  protein_per_100: 18,
  fat_per_100: 5,
  carbs_per_100: 3,
  kcal_per_100: 120,
};

assertEqual(parseMealItem({}), null, "an item needs an id");
const item = parseMealItem({
  id: "item-1",
  user_id: "u",
  meal_id: "meal-1",
  food_id: "food-1",
  name_snapshot: "Творог",
  grams: 200,
  protein: 36,
  fat: 10,
  carbs: 6,
  kcal: 240,
});
assertEqual(item?.grams, 200, "grams stay");
assertEqual(item?.name_snapshot, "Творог", "name stays");

assertEqual(
  readMealItemsPayload({ items: [item, { grams: 1 }, null] }).map(
    (row) => row.id,
  ),
  ["item-1"],
  "rows without an id drop",
);
assertEqual(readMealItemsPayload({}), [], "no list is empty");

assertEqual(
  parseMealTemplateItemView({ id: "row", food: {} }),
  null,
  "food needs an id",
);
const view = parseMealTemplateItemView({
  id: "row-1",
  meal_type: "nope",
  grams: 150,
  protein: 20,
  food,
});
assertEqual(view?.meal_type, "snack", "an unknown meal becomes a snack");
assertEqual(view?.food.name, "Творог", "the food stays on the row");
assertEqual(view?.grams, 150, "template grams stay");

const detail = parseMealTemplateDetail({
  id: "tpl",
  name: "Будни",
  day_type: "nope",
  is_active: 1,
  items: [{ id: "row-1", grams: 150, food }],
});
assertEqual(detail?.day_type, "rest", "an unknown day type is rest");
assertEqual(detail?.is_active, true, "a truthy flag is active");
assertEqual(detail?.items.length, 1, "one template row");
assertEqual(
  parseMealTemplateDetail({ name: "Будни" }),
  null,
  "a template needs an id",
);

console.log("meal parse ok");
