<?php

declare(strict_types=1);

namespace App\Identity\Application\Command;

use App\Identity\Application\Port\LoginLinks;
use App\Identity\Domain\Event\LoginLinkRequested;
use App\Identity\Domain\Repository\UserRepository;
use App\Shared\Application\Bus\CommandHandler;
use App\Shared\Application\Bus\EventPublisher;

/** Sends the link only to an active account. The caller is never told, or it would reveal who has one. */
final readonly class RequestLoginLinkHandler implements CommandHandler
{
    public function __construct(private UserRepository $users, private LoginLinks $links, private EventPublisher $events)
    {
    }

    public function __invoke(RequestLoginLink $command): void
    {
        $user = $this->users->findByEmail($command->email);
        if (null === $user || !$user->isActive()) {
            return;
        }

        $this->events->publish(new LoginLinkRequested((int) $user->getId(), $this->links->pathFor($user)));
    }
}
