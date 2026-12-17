function findKey(option: object, keys: (PropertyKey | undefined)[]) {
  return keys.find((key): key is PropertyKey => key !== undefined && Object.hasOwn(option, key));
}

function getProperty(option: unknown, keys: (PropertyKey | undefined)[], fallback: unknown): unknown {
  if (typeof option !== 'object' || option === null) {
    return fallback;
  }

  const key = findKey(option, keys);
  return key === undefined ? fallback : (option as Record<PropertyKey, unknown>)[key];
}

/**
 * The label of an option: its `labelKey` property, or the first of `label`, `id`, `key` and `value` that it has. The
 * fallback is returned for options without any of those, and for values that are not objects.
 */
export function getOptionLabel(option: unknown, labelKey?: PropertyKey, fallback?: unknown): unknown {
  return getProperty(option, [labelKey, 'label', 'id', 'key', 'value'], fallback);
}

/**
 * The value of an option: its `valueKey` property, or the first of `id`, `key` and `value` that it has. The fallback is
 * returned for options without any of those, and for values that are not objects.
 */
export function getOptionValue(option: unknown, valueKey?: PropertyKey, fallback?: unknown): unknown {
  return getProperty(option, [valueKey, 'id', 'key', 'value'], fallback);
}
