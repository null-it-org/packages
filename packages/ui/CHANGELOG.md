# @null-it-org/ui

## 0.1.0

### Minor Changes

- 39cd82e: Initial release
- 6d9ef8e: Add the `CheckboxInput`, `SwitchInput` and `RadioGroupInput` form inputs.
- 38282b2: Add the `CodeBlock` component, with self-contained, lazily loaded syntax highlighting through highlight.js.
- a862e26: Add `ComboboxInput` (single and multiple selection, filtering, clearing) and the `enumToOptions`, `enumToTranslatedOptions`, `getOptionLabel` and `getOptionValue` helpers.
- 206299a: Add `DataTable` with `DataTableConfig`: server-side sorting, filtering and pagination, row actions, row selection and column visibility.
- d989169: Add CalendarInput, CalendarRangeInput, DateInput, DateRangeInput and TimeInput, plus the `dateToCalendarDate`, `formatDate` and `formatDateRange` helpers.
- c49826c: Add `DropdownButton`, a `BaseButton` that opens a menu of click or link options.
- 29aa2d8: Add FormWrapper and the form field components, which bind the form inputs to an Inertia form with Laravel Precognition.
- 2bbf4af: Add `FormLabel`, `ValidationError` and the shared form input props with the `useFormFieldA11y` composable.
- e105281: Upgrade to Inertia 3 and use its built-in Precognition support. Breaking: `@inertiajs/vue3` and `@inertiajs/core` `^3` are required, `laravel-precognition-vue-inertia` is no longer used, and the form exposed by FormWrapper is an `InertiaPrecognitiveForm` without `setData`.
- 4235b9e: Add the `LightBox` component, an image viewer with zoom, rotation and navigation built on vue-easy-lightbox.
- 7034d2c: Add the `IncrementInput` and `SliderInput` form inputs.
- 2bca0c1: Add the `PageHeader` and `BreadCrumbs` components, and the `maxBreadCrumbs` UI config option.
- 27d78af: Add the `Panel` and `PriceDisplay` components, and the `Currency` enum with the `formatPrice` helper.
- f3555d6: Add `RemoteComboboxInput`, a combobox that loads, searches and paginates its options from an API using `@null-it-org/communication`.
- 4f91abe: Add `DefaultSidebar`, a collapsible application sidebar with rights-filtered navigation, nested items, a user menu and a mobile drawer.
- 34f68b0: Add the Add, Cancel, Clone, Connect, Edit, Reload, Save and Settings button presets, let callers override a preset's icon, variant and type, and show a not-allowed cursor on disabled buttons.
- 9623c73: Add the TextInput and TextAreaInput form components.
- 51671f4: Add the `Toaster` component and re-export `toast` from vue-sonner to display notifications.
- c386532: Add `DefaultTooltip`, migrated from vue-components and reimplemented on the shadcn-vue (reka-ui) tooltip.

### Patch Changes

- Updated dependencies [2822a2d]
  - @null-it-org/communication@0.1.0
