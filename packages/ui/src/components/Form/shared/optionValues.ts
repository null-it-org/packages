import { getOptionValue } from '../../../lib/options';
import type { FormValue } from './FormContext';

/** A combobox works with whole options, the form only holds their values */
export function optionsToFormValue(value: unknown, valueKey: PropertyKey): FormValue {
  if (Array.isArray(value)) {
    return value.map(entry => getOptionValue(entry, valueKey, entry) as FormValue);
  }

  return getOptionValue(value, valueKey, value) as FormValue;
}
