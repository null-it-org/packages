<?php

namespace NullIt\RemoteUtils\Commands;

use Illuminate\Console\Command;

class RemoteUtilsCommand extends Command
{
    public $signature = 'remote-utils';

    public $description = 'My command';

    public function handle(): int
    {
        $this->comment('All done');

        return self::SUCCESS;
    }
}
