<?php

declare(strict_types=1);

namespace App\Identity\Application\Command;

/** Someone wants to sign in with this email. */
final readonly class RequestLoginLink
{
    public function __construct(public string $email)
    {
    }
}
