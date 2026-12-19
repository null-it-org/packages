<?php

declare(strict_types=1);

namespace NullIt\RemoteUtils\Traits;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;
use LogicException;
use NullIt\RemoteUtils\Interfaces\ServerConnection;
use RuntimeException;

trait HasFilesystemConnection
{
    public function getFilesystemConnection(): Filesystem
    {
        foreach (config()->array('remote-utils.storage.driver-priority') as $driver) {
            return match ($driver) {
                'ftp' => $this->getFtpFilesystem(),
                'sftp' => $this->getSftpFilesystem(),
                default => throw new RuntimeException("Filesystem [$driver] does not have an implementation")
            };
        }

        throw new RuntimeException('No suitable filesystem drivers configured. Ensure config remote-utils.storage.driver_priority is filled');
    }

    private function getFtpFilesystem(): Filesystem
    {
        if (!($this instanceof ServerConnection)) {
            throw new LogicException('HasServerConnection requires the using class to implement the ServerConnection interface');
        }

        $host = $this->getHost();
        $port = $this->getFtpPort();
        $username = $this->getFtpUsername();
        $password = $this->getFtpPassword();
        $root = $this->getStorageRoot();

        return Storage::createFtpDriver([
            'driver'   => 'ftp',
            'host'     => $host,
            'port'     => $port,
            'username' => $username,
            'password' => $password,
            'root'     => $root,
        ]);
    }

    private function getSftpFilesystem(): Filesystem
    {
        if (!($this instanceof ServerConnection)) {
            throw new LogicException('HasServerConnection requires the using class to implement the ServerConnection interface');
        }

        $host = $this->getHost();
        $port = $this->getSshPort();
        $username = $this->getSshUsername();
        $key = $this->getSshKey();
        $password = $this->getSshPassphrase();
        $root = $this->getStorageRoot();
        $fingerprint = $this->getSshFingerprint();

        return Storage::createSftpDriver([
            'driver'          => 'sftp',
            'host'            => $host,
            'port'            => $port,
            'username'        => $username,
            'privateKey'      => $key,
            'passphrase'      => $password,
            'root'            => $root,
            'hostFingerprint' => $fingerprint,
        ]);
    }
}
