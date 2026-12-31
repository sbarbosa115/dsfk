<?php

declare(strict_types=1);

namespace App\Settings\UI\Http\Output;

use App\Settings\Domain\Model\MailEncryption;
use App\Settings\Domain\Model\MailServer;

final readonly class MailServerOutput
{
    public function __construct(
        /** false: none is saved, and emails go through the server's own MAILER_DSN */
        public bool $configured,
        public ?string $host = null,
        public ?int $port = null,
        public ?MailEncryption $encryption = null,
        public ?string $username = null,
        /** The password itself is never sent */
        public bool $hasPassword = false,
        public ?string $fromAddress = null,
        public ?string $fromName = null,
    ) {
    }

    public static function from(?MailServer $server): self
    {
        return null === $server ? new self(false) : new self(
            true,
            $server->getHost(),
            $server->getPort(),
            $server->getEncryption(),
            $server->getUsername(),
            null !== $server->getPassword(),
            $server->getFromAddress(),
            $server->getFromName(),
        );
    }
}
