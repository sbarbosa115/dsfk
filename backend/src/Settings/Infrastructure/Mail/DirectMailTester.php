<?php

declare(strict_types=1);

namespace App\Settings\Infrastructure\Mail;

use App\Settings\Application\Port\MailTester;
use App\Shared\Domain\Error\InvalidValue;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Symfony\Component\Mime\Email;
use Symfony\Contracts\Translation\TranslatorInterface;

final readonly class DirectMailTester implements MailTester
{
    public function __construct(private TransportInterface $transport, private TranslatorInterface $translator)
    {
    }

    public function sendTo(string $email): void
    {
        $message = (new Email())
            ->to($email)
            ->subject($this->translator->trans('mail_test.subject', [], 'emails'))
            ->text($this->translator->trans('mail_test.body', [], 'emails'));
        try {
            $this->transport->send($message);
        } catch (TransportExceptionInterface $e) {
            throw new InvalidValue('mail_test_failed', ['detail' => mb_substr(mb_scrub($e->getMessage()), 0, 500)]);
        }
    }
}
