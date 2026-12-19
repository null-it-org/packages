<?php

declare(strict_types=1);

namespace NullIt\RemoteUtils\Traits;

use Exception;
use LogicException;
use NullIt\RemoteUtils\Interfaces\ServerConnection;
use Spatie\Ssh\Ssh;
use Symfony\Component\Process\Process;

trait HasSshConnection
{
    protected ?Process $ssh = null;

    /**
     * @throws Exception
     */
    public function getSshConnection(): Process
    {
        if (!($this instanceof ServerConnection)) {
            throw new LogicException('HasSshConnection requires the using class to implement the ServerConnection interface');
        }

        if (!$this->ssh) {
            $host = $this->getHost();
            $port = $this->getSshPort();
            $username = $this->getSshUsername();
            $key = $this->getSshKey();

            $keyFile = tempnam('php://temp', 'key');
            file_put_contents($keyFile, $key);

            $this->ssh = Ssh::create($username, $host)
                ->usePort($port)
                ->usePrivateKey($keyFile);

            unlink($keyFile);
        }

        return $this->ssh;
    }
}
