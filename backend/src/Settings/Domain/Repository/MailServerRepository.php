<?php

declare(strict_types=1);

namespace App\Settings\Domain\Repository;

use App\Settings\Domain\Model\MailServer;

interface MailServerRepository
{
    /** null: none is set, so emails go through MAILER_DSN. */
    public function current(): ?MailServer;

    public function add(MailServer $server): void;

    public function remove(MailServer $server): void;
}
