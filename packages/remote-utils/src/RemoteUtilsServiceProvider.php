<?php

namespace NullIt\RemoteUtils;

use NullIt\RemoteUtils\Commands\RemoteUtilsCommand;
use Spatie\LaravelPackageTools\Package;
use Spatie\LaravelPackageTools\PackageServiceProvider;

class RemoteUtilsServiceProvider extends PackageServiceProvider
{
    public function configurePackage(Package $package): void
    {
        /*
         * This class is a Package Service Provider
         *
         * More info: https://github.com/spatie/laravel-package-tools
         */
        $package
            ->name('remote-utils')
            ->hasConfigFile()
            ->hasViews()
            ->hasMigration('create_remote_utils_table')
            ->hasCommand(RemoteUtilsCommand::class);
    }
}
