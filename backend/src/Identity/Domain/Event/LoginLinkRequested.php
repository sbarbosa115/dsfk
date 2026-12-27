<?php

declare(strict_types=1);

namespace App\Identity\Domain\Event;

/** An active user asked to sign in: the link has to reach them by email, and nobody else. */
final readonly class LoginLinkRequested
{
    public function __construct(
        public int $userId,
        /** The app's path that signs them in, e.g. "/login/link?user=…". */
        #[\SensitiveParameter] public string $path,
    ) {
    }
}
