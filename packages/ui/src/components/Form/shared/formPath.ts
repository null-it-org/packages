function isContainer(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Keys that would reach a prototype instead of the form data */
const unsafeKeys = new Set(['__proto__', 'constructor', 'prototype']);

function segments(path: string) {
  const keys = path.split('.');
  if (keys.some(key => unsafeKeys.has(key))) {
    throw new Error(`"${path}" can't be used as the name of a form field.`);
  }
  return keys;
}

/** Reads a value by its dot-separated path, like `user.address.city` or `items.0.name` */
export function getPath(target: unknown, path: string): unknown {
  return segments(path).reduce<unknown>(
    (value, key) => (isContainer(value) && Object.hasOwn(value, key) ? value[key] : undefined),
    target,
  );
}

/** Writes a value by its dot-separated path. Missing objects and arrays along the way are created. */
export function setPath(target: object, path: string, value: unknown): void {
  const keys = segments(path);
  let current = target as Record<string, unknown>;

  keys.slice(0, -1).forEach((key, index) => {
    if (!isContainer(current[key])) {
      current[key] = /^\d+$/.test(keys[index + 1]) ? [] : {};
    }
    current = current[key] as Record<string, unknown>;
  });

  current[keys[keys.length - 1]] = value;
}
