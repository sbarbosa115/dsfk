<?php

declare(strict_types=1);

namespace App\Settings\Infrastructure\Mail;

use App\Settings\Application\Port\SecretBox;
use App\Settings\Domain\Model\MailEncryption;
use App\Settings\Domain\Model\MailServer;
use App\Settings\Domain\Repository\MailServerRepository;
use Symfony\Component\DependencyInjection\Attribute\AsDecorator;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\Envelope;
use Symfony\Component\Mailer\Exception\TransportException;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport;
use Symfony\Component\Mailer\Transport\Dsn;
use Symfony\Component\Mailer\Transport\Smtp\SmtpTransport;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Symfony\Component\Mailer\Transport\Transports;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\RawMessage;

/**
 * Sends every email through the mail server saved in Configuración, or through MAILER_DSN when none is saved. The
 * server is read for each email, so a change applies at once, also in a worker that is already running.
 */
#[AsDecorator('mailer.transports')]
final readonly class ConfiguredTransport implements TransportInterface
{
    /** Seconds without an answer; PHP's default (60) would keep the person testing the server waiting. */
    private const TIMEOUT = '10';

    public function __construct(
        private TransportInterface $inner,
        private MailServerRepository $servers,
        private SecretBox $secrets,
        #[Autowire(service: 'mailer.transport_factory')] private Transport $factory,
    ) {
    }

    public function send(RawMessage $message, ?Envelope $envelope = null): ?SentMessage
    {
        $server = $this->servers->current();
        if (null === $server) {
            return $this->inner->send($message, $envelope);
        }

        if ($message instanceof Email && [] === $message->getFrom()) {
            // Mail servers refuse senders that are not the account's: this one goes with its server.
            $message = (clone $message)->from(new Address($server->getFromAddress(), $server->getFromName()));
        }
        $transport = $this->factory->fromDsnObject($this->dsn($server));
        try {
            return $transport->send($message, $envelope);
        } finally {
            if ($transport instanceof SmtpTransport) {
                $transport->stop();
            }
        }
    }

    /** The framework closes "mailer.transports" on shutdown, which is this service now. */
    public function close(): void
    {
        if ($this->inner instanceof Transports) {
            $this->inner->close();
        }
    }

    public function __toString(): string
    {
        return (string) $this->inner;
    }

    private function dsn(MailServer $server): Dsn
    {
        $options = ['timeout' => self::TIMEOUT] + match ($server->getEncryption()) {
            MailEncryption::Ssl => [],
            MailEncryption::StartTls => ['require_tls' => 'true'],
            MailEncryption::None => ['auto_tls' => 'false'],
        };
        try {
            $password = null === $server->getPassword() ? null : $this->secrets->decrypt($server->getPassword());
        } catch (\RuntimeException $e) {
            throw new TransportException($e->getMessage(), 0, $e);
        }

        return new Dsn(MailEncryption::Ssl === $server->getEncryption() ? 'smtps' : 'smtp', $server->getHost(), $server->getUsername(), $password, $server->getPort(), $options);
    }
}
