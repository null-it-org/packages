<?php

use Illuminate\Support\Facades\Process;
use NullIt\RemoteUtils\Tests\resources\TestConnection;

describe('SSH test', function () {
    beforeEach(function () {
        $this->connection = new TestConnection();

        // Default username for ssh image
        $port = $this->connection->getSshPort();
        $this->tag = Process::run('docker build ./tests/resources -f ./tests/resources/ssh.Dockerfile -q')->output();
        $this->dockerProcess = Process::start("docker run -p 2222:$port $this->tag");

    });

    afterEach(function () {
        /** @var $process \Illuminate\Process\InvokedProcess */
        $process = $this->dockerProcess;
        $process->stop();
        Process::run("docker image rm -f $this->tag");
    });

    it('can connect', function () {
        /** @var $process \Symfony\Component\Process\Process */
        $process = $this->connection->getSshConnection();
        expect($process->run('echo 0'))->toBe(0);
    });
});
