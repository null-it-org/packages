import { toRaw, watch, type Ref } from 'vue';
import { getOptionValue } from '../../../lib/options';

/**
 * Replaces an incomplete value (the raw value of an option, or a partial option) by the option it belongs to. Values
 * without a matching option are returned as they are. Returns the given value itself when nothing changed.
 */
export function resolveValueFromList(value: unknown, options: readonly unknown[], valueKey: PropertyKey): unknown {
  if (Array.isArray(value)) {
    const resolved: unknown[] = value.map(entry => resolveValueFromList(entry, options, valueKey));
    return resolved.some((entry, index) => entry !== value[index]) ? resolved : value;
  }

  if (value === null || value === undefined) {
    return value;
  }

  const key = getOptionValue(value, valueKey, value);
  const match = options.find(option => getOptionValue(option, valueKey, option) === key);

  return match === undefined || toRaw(match) === toRaw(value) ? value : match;
}

/** Keeps `value` resolved against `options`, also when either of them only arrives later. */
export function useValueFromList<V>(value: Ref<V>, options: () => readonly unknown[], valueKey: () => PropertyKey) {
  watch(
    [value, options],
    () => {
      const resolved = resolveValueFromList(value.value, options(), valueKey());
      if (resolved !== value.value) {
        value.value = resolved as V;
      }
    },
    { immediate: true },
  );
}
