/** After a label read, the pack is the product card. A one-off lump would drop it. */
export function unknownBarcodeLead(labelApplied: boolean): string {
  if (labelApplied) {
    return "Этикетка прочитана — проверь цифры и запомни пачку. Потом укажешь, сколько съел.";
  }
  return "Этого кода нет в каталоге. Можно запомнить пачку или записать только сегодняшнюю порцию, без карточки продукта.";
}

export function showUnknownBarcodeLump(input: {
  hasLump: boolean;
  labelApplied: boolean;
  saving: boolean;
}): boolean {
  return input.hasLump && !input.labelApplied && !input.saving;
}
