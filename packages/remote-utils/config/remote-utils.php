<?php

// config for null-it/remote-utils
return [
    'storage' => [
        'driver-priority' => explode(env('REMOTE_UTILS_STORAGE_DRIVER_PRIORITY', 'ftp,sftp'), ','),
    ]
];
