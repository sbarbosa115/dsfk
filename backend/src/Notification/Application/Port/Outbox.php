<?php

declare(strict_types=1);

namespace App\Notification\Application\Port;

/**
 * Sends an email per recipient (each address once; nulls skipped), rendered from `emails/<template>.html.twig`,
 * with the subject "<template>.subject" of the emails translations. A mail problem never breaks the action that
 * caused it.
 */
interface Outbox
{
    /**
     * Through the queue: the usual way.
     *
     * @param list<Recipient|null>            $to
     * @param array<string, string|int|float> $subject the subject's parameters, e.g. ['project' => 'Torre Norte']
     * @param array<string, mixed>            $context
     */
    public function send(array $to, string $template, array $subject, array $context): void;

    /**
     * Before returning, without the queue: for an email someone is waiting for.
     *
     * @param list<Recipient|null>            $to
     * @param array<string, string|int|float> $subject
     * @param array<string, mixed>            $context
     */
    public function sendNow(array $to, string $template, array $subject, array $context): void;
}
