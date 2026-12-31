<?php

declare(strict_types=1);

namespace App\Settings\Application\Port;

/** Encrypts a secret that has to be stored and read back, so a copy of the database does not reveal it. */
interface SecretBox
{
    public function encrypt(#[\SensitiveParameter] string $secret): string;

    /** @throws \RuntimeException when it was encrypted with another key, or changed */
    public function decrypt(string $encrypted): string;
}
