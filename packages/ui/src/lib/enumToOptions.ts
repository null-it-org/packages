export type EnumOption<T extends object, L = keyof T> = { label: L; value: T[keyof T] };

/**
 * Converts a TypeScript enum (numeric, string or mixed) into options for a combobox or similar input. The label is the
 * name of the case.
 */
export function enumToOptions<T extends object>(enumObj: T): EnumOption<T>[] {
  return (
    Object.keys(enumObj)
      // Numeric cases also have a reverse mapping from value to name. An enum case name can't be numeric.
      .filter(key => Number.isNaN(Number(key)))
      .map(key => ({ label: key as keyof T, value: enumObj[key as keyof T] }))
  );
}

/** Like `enumToOptions`, but takes the labels from `translations`, keyed by the lowercased case name. */
export function enumToTranslatedOptions<T extends object>(
  enumObj: T,
  translations: Record<string, string>,
): EnumOption<T, string>[] {
  return enumToOptions(enumObj).map(({ label, value }) => {
    const key = String(label).toLowerCase();

    return { label: Object.hasOwn(translations, key) ? translations[key] : `Missing translation for ${key}`, value };
  });
}
