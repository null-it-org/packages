import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PlopTypes } from '@turbo/gen';

/** Organisation constants shared by every generated package. */
const ORG = {
  name: 'Null IT',
  slug: 'null-it',
  namespace: 'NullIt',
  host: 'null-it.org',
  github: 'null-it-org',
  authorName: 'Danny Pas',
  authorEmail: 'mail@null-it.org',
} as const;

const studly = (value: string): string =>
  value
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

/** Pint orders imports alphabetically, so a vendor namespace has to slot in among the others. */
const sortImports = (imports: string[]): string =>
  [...imports].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())).join('\n');

/** Free text ends up unescaped in JSON and PHP files, so keep it simple. */
const plainText = (label: string) => (input: string) =>
  /^[^"\\\n]+$/.test(input.trim()) || `${label} is required and cannot contain quotes or backslashes`;

export default function generator(plop: PlopTypes.NodePlopAPI): void {
  plop.setGenerator('php-package', {
    description: `Create a Laravel PHP package in packages/<name>, based on spatie/package-skeleton-laravel`,
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Package name (kebab-case, e.g. laravel-ray):',
        validate: (input: string) => {
          if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(input)) {
            return 'Use lowercase kebab-case, e.g. my-package';
          }
          if (existsSync(resolve('packages', input))) {
            return `packages/${input} already exists`;
          }
          return true;
        },
      },
      {
        type: 'input',
        name: 'description',
        message: 'Package description:',
        default: (answers: { name: string }) => `This is my package ${answers.name}`,
        validate: plainText('Description'),
      },
      {
        type: 'input',
        name: 'className',
        message: 'Main class name:',
        default: (answers: { name: string }) => studly(answers.name),
        validate: (input: string) => /^[A-Z][A-Za-z0-9]*$/.test(input) || 'Use a StudlyCase PHP class name',
      },
      {
        type: 'input',
        name: 'vendor',
        message: 'Composer vendor:',
        default: ORG.slug,
        validate: (input: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(input) || 'Use a lowercase slug',
      },
      {
        type: 'input',
        name: 'namespace',
        message: 'Vendor PHP namespace:',
        default: ORG.namespace,
        validate: (input: string) => /^[A-Z][A-Za-z0-9]*$/.test(input) || 'Use a StudlyCase namespace segment',
      },
      {
        type: 'input',
        name: 'organisation',
        message: 'Organisation:',
        default: ORG.name,
        validate: plainText('Organisation'),
      },
      {
        type: 'input',
        name: 'authorName',
        message: 'Author name:',
        default: ORG.authorName,
        validate: plainText('Author name'),
      },
      {
        type: 'input',
        name: 'authorEmail',
        message: 'Author email:',
        default: ORG.authorEmail,
        validate: (input: string) => /^[^\s"\\@]+@[^\s"\\@]+$/.test(input) || 'Enter a valid email address',
      },
    ],
    actions: [
      // Derive the values the templates need. Backslashes get their own
      // variables because Handlebars treats "\{{" as an escape sequence.
      (answers) => {
        const data = answers as Record<string, string>;
        data.tableName = data.name.replaceAll('-', '_');
        data.ns = `${data.namespace}\\${data.className}`;
        data.nsJson = `${data.namespace}\\\\${data.className}`;
        data.bs = '\\';
        data.providerImports = sortImports([
          'use Spatie\\LaravelPackageTools\\Package;',
          'use Spatie\\LaravelPackageTools\\PackageServiceProvider;',
          `use ${data.ns}\\Commands\\${data.className}Command;`,
        ]);
        data.testCaseImports = sortImports([
          'use Illuminate\\Database\\Eloquent\\Factories\\Factory;',
          'use Orchestra\\Testbench\\TestCase as Orchestra;',
          `use ${data.ns}\\${data.className}ServiceProvider;`,
        ]);
        return 'Derived template variables';
      },
      {
        type: 'addMany',
        destination: '{{ turbo.paths.root }}/packages/{{ name }}',
        base: 'templates/php-package',
        templateFiles: 'templates/php-package/**/*',
        globOptions: { dot: true },
        stripExtensions: ['hbs'],
      },
      {
        type: 'add',
        path: '{{ turbo.paths.root }}/.github/workflows/release-{{ name }}.yml',
        templateFile: 'templates/release-workflow.yml.hbs',
      },
      {
        type: 'add',
        path: '{{ turbo.paths.root }}/.changeset/add-{{ name }}.md',
        templateFile: 'templates/changeset.md.hbs',
      },
      (answers) => {
        const { name } = answers as { name: string };
        return [
          `Created packages/${name}. Next steps:`,
          `  pnpm install`,
          `  (cd packages/${name} && composer install)`,
          `  pnpm turbo run test:php lint:check:php check-types:php --filter=@null-it-org/${name}`,
        ].join('\n');
      },
    ],
  });
}
