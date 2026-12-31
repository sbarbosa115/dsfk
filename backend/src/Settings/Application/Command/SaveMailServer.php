<?php

declare(strict_types=1);

namespace App\Settings\Application\Command;

use App\Settings\Domain\Model\MailEncryption;

final readonly class SaveMailServer
{
    public function __construct(
        public string $host,
        public int $port,
        public MailEncryption $encryption,
        /** null: the server takes emails without signing in */
        public ?string $username,
        /** null: keep the stored one */
        #[\SensitiveParameter]
        public ?string $password,
        public string $fromAddress,
        public string $fromName,
    ) {
    }
}
