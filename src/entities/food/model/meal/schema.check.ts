import {
  templateItemGramsSchema,
  templateItemReorderSchema,
  templateItemWriteSchema,
} from "./schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  templateItemWriteSchema.safeParse({
    mealType: "lunch",
    foodId: "oats",
    grams: 80,
  }).success,
  true,
  "a template row is accepted",
);
assertEqual(
  templateItemWriteSchema.safeParse({
    mealType: "brunch",
    foodId: "oats",
    grams: 80,
  }).success,
  false,
  "an unknown meal fails",
);
assertEqual(
  templateItemGramsSchema.safeParse({ grams: 0 }).success,
  false,
  "zero grams fail",
);
assertEqual(
  templateItemGramsSchema.safeParse({ grams: 1 }).success,
  true,
  "one gram stays",
);

const itemId = "11111111-1111-4111-8111-111111111111";
assertEqual(
  templateItemReorderSchema.safeParse({ mealType: "dinner", itemIds: [] })
    .success,
  false,
  "reorder needs one id",
);
assertEqual(
  templateItemReorderSchema.safeParse({ mealType: "dinner", itemIds: [itemId] })
    .success,
  true,
  "reorder accepts one id",
);

console.log("meal template schema ok");
