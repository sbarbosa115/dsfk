<?php

declare(strict_types=1);

namespace App\Settings\Application\Port;

interface MailTester
{
    /**
     * Sends a test email now, without the queue, so the mail server's own answer comes back.
     *
     * @throws \App\Shared\Domain\Error\InvalidValue `mail_test_failed`, with the server's answer as `detail`
     */
    public function sendTo(string $email): void;
}
