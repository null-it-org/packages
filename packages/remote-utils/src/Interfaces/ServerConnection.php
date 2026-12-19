<?php

declare(strict_types=1);

namespace NullIt\RemoteUtils\Interfaces;

// TODO: Docker & Kube API connections
interface ServerConnection
{
    public function getHost(): string;

    public function getStorageRoot(): ?string;

    public function getFtpPort(): ?int;

    public function getSshPort(): ?int;

    public function getFtpUsername(): ?string;

    public function getFtpPassword(): ?string;

    public function getSshKey(): ?string;

    public function getSshUsername(): ?string;

    public function getSshPassphrase(): ?string;

    public function getSshFingerprint(): ?string;
}
