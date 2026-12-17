import { describe, expect, it } from 'vitest';
import { enumToOptions, enumToTranslatedOptions } from './enumToOptions';

enum Numeric {
  Draft,
  Published,
  Archived = 10,
}

enum Text {
  Draft = 'draft',
  Published = 'published',
  Archived = 'archived',
}

enum Mixed {
  No = 0,
  Yes = 'yes',
}

describe('enumToOptions', () => {
  it('converts a numeric enum, keeping numeric values', () => {
    expect(enumToOptions(Numeric)).toEqual([
      { label: 'Draft', value: 0 },
      { label: 'Published', value: 1 },
      { label: 'Archived', value: 10 },
    ]);
  });

  // Regression: the old implementation assumed a reverse mapping and split the values of a string enum in half
  it('converts a string enum', () => {
    expect(enumToOptions(Text)).toEqual([
      { label: 'Draft', value: 'draft' },
      { label: 'Published', value: 'published' },
      { label: 'Archived', value: 'archived' },
    ]);
  });

  it('converts a mixed enum', () => {
    expect(enumToOptions(Mixed)).toEqual([
      { label: 'No', value: 0 },
      { label: 'Yes', value: 'yes' },
    ]);
  });

  it('converts an empty enum', () => {
    expect(enumToOptions({})).toEqual([]);
  });
});

describe('enumToTranslatedOptions', () => {
  it('takes labels from the translations by lowercased case name', () => {
    expect(enumToTranslatedOptions(Text, { draft: 'Concept', published: 'Live', archived: 'Old' })).toEqual([
      { label: 'Concept', value: 'draft' },
      { label: 'Live', value: 'published' },
      { label: 'Old', value: 'archived' },
    ]);
  });

  it('marks missing translations', () => {
    expect(enumToTranslatedOptions(Numeric, { draft: 'Concept' })).toEqual([
      { label: 'Concept', value: 0 },
      { label: 'Missing translation for published', value: 1 },
      { label: 'Missing translation for archived', value: 10 },
    ]);
  });
});
