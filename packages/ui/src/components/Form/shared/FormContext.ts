import type { InertiaPrecognitiveForm } from '@inertiajs/vue3';
import type { InjectionKey } from 'vue';

/** A value that can be held by the data of a form */
export type FormValue =
  string | number | boolean | null | undefined | Date | Blob | FormValue[] | { [key: string]: FormValue };

export type FormData = Record<string, FormValue>;

export type FormContext = {
  form: InertiaPrecognitiveForm<FormData>;
  debug: boolean;
  precognitive: boolean;
};

/** Provided by `FormWrapper` to the fields inside of it */
export const formContextKey: InjectionKey<FormContext> = Symbol('null-it:form');
