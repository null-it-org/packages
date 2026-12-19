<?php

namespace NullIt\RemoteUtils\Facades;

use Illuminate\Support\Facades\Facade;

/**
 * @see \NullIt\RemoteUtils\RemoteUtils
 */
class RemoteUtils extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return \NullIt\RemoteUtils\RemoteUtils::class;
    }
}
