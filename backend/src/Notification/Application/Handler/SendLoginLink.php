<?php

declare(strict_types=1);

namespace App\Notification\Application\Handler;

use App\Identity\Domain\Event\LoginLinkRequested;
use App\Notification\Application\Port\Outbox;
use App\Notification\Application\Port\Recipients;
use App\Shared\Application\Bus\EventHandler;

/** Sent at once, not queued: the person is waiting for it, and the link lasts only 15 minutes. */
final readonly class SendLoginLink implements EventHandler
{
    public function __construct(private Recipients $recipients, private Outbox $outbox)
    {
    }

    public function __invoke(LoginLinkRequested $event): void
    {
        $this->outbox->sendNow([$this->recipients->person($event->userId)], 'login_link', [], ['path' => $event->path]);
    }
}
