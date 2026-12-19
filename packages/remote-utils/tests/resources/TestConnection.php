<?php

declare(strict_types=1);

namespace NullIt\RemoteUtils\Tests\resources;

use NullIt\RemoteUtils\Interfaces\ServerConnection;
use NullIt\RemoteUtils\Traits\HasFilesystemConnection;
use NullIt\RemoteUtils\Traits\HasSshConnection;

class TestConnection implements ServerConnection
{
    use HasSshConnection;
    use HasFilesystemConnection;

    public function getHost(): string
    {
        return '127.0.0.1';
    }

    public function getStorageRoot(): ?string
    {
        return '/';
    }

    public function getFtpPort(): ?int
    {
        return 221;
    }

    public function getSshPort(): ?int
    {
        return 2233;
    }

    public function getFtpUsername(): ?string
    {
        // TODO: Implement getFtpUsername() method.
    }

    public function getFtpPassword(): ?string
    {
        // TODO: Implement getFtpPassword() method.
    }

    public function getSshKey(): ?string
    {
        return file_get_contents(__DIR__ . '/ssh_key');
    }

    public function getSshUsername(): ?string
    {
        return 'linuxserver.io';
    }

    public function getSshPassphrase(): ?string
    {
        return null;
    }

    public function getSshFingerprint(): ?string
    {
        return null;
    }
}
