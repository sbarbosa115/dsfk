<?php

declare(strict_types=1);

namespace App\Settings\Application\Command;

use App\Settings\Domain\Repository\MailServerRepository;
use App\Shared\Application\Bus\CommandHandler;

final readonly class RemoveMailServerHandler implements CommandHandler
{
    public function __construct(private MailServerRepository $servers)
    {
    }

    public function __invoke(RemoveMailServer $command): void
    {
        $server = $this->servers->current();
        if (null !== $server) {
            $this->servers->remove($server);
        }
    }
}
