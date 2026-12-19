# A package containing connectivity utilities for external servers

A Laravel package by Null IT, part of the [packages monorepo](https://github.com/null-it-org/packages).

## Installation

```bash
composer require null-it/remote-utils
```

You can publish and run the migrations with:

```bash
php artisan vendor:publish --tag="remote-utils-migrations"
php artisan migrate
```

You can publish the config file with:

```bash
php artisan vendor:publish --tag="remote-utils-config"
```

Optionally, you can publish the views using:

```bash
php artisan vendor:publish --tag="remote-utils-views"
```

## Usage

```php
$instance = new NullIt\RemoteUtils\RemoteUtils();
```

## Development

Run from the repository root (after `composer install` in this package):

```bash
pnpm turbo run test:php lint:check:php check-types:php --filter=@null-it/remote-utils
```

or from this directory: `composer test`, `composer analyse`, `composer format`.

## Changelog

Please see [CHANGELOG](CHANGELOG.md) for more information on what has changed recently.

## Credits

- [Danny Pas](mailto:mail@null-it.org)

## License

The MIT License (MIT). Please see [License File](LICENSE.md) for more information.
