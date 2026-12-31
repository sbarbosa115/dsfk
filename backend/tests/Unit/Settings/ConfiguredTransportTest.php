<?php

declare(strict_types=1);

namespace App\Tests\Unit\Settings;

use App\Settings\Domain\Model\MailEncryption;
use App\Settings\Domain\Model\MailServer;
use App\Settings\Domain\Repository\MailServerRepository;
use App\Settings\Infrastructure\Mail\ConfiguredTransport;
use App\Settings\Infrastructure\Security\OpenSslSecretBox;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Mailer\Envelope;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\SentMessage;
use Symfony\Component\Mailer\Transport;
use Symfony\Component\Mailer\Transport\Dsn;
use Symfony\Component\Mailer\Transport\TransportFactoryInterface;
use Symfony\Component\Mailer\Transport\TransportInterface;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\RawMessage;

final class ConfiguredTransportTest extends TestCase
{
    /** @var list<Dsn> */
    private array $connections = [];
    /** @var list<array{string, RawMessage}> */
    private array $sent = [];

    public function testWithoutASavedServerTheEmailGoesThroughMailerDsnUntouched(): void
    {
        $this->transport(null)->send($email = $this->email());

        self::assertSame([['env', $email]], $this->sent);
        self::assertSame([], $this->connections);
    }

    /** @param array<string, string> $options */
    #[DataProvider('encryptions')]
    public function testTheSavedServerSendsFromItsOwnAddress(MailEncryption $encryption, string $scheme, array $options): void
    {
        $this->transport($this->server($encryption))->send($this->email());

        [$dsn] = $this->connections;
        self::assertSame([$scheme, 'mail.example.com', 2525, 'obra@example.com', 'p@ss'], [$dsn->getScheme(), $dsn->getHost(), $dsn->getPort(), $dsn->getUser(), $dsn->getPassword()]);
        foreach ($options as $name => $value) {
            self::assertSame($value, $dsn->getOption($name));
        }
        [[$through, $message]] = $this->sent;
        self::assertSame('saved', $through);
        self::assertInstanceOf(Email::class, $message);
        self::assertSame('"Obras" <no-reply@example.com>', $message->getFrom()[0]->toString());
    }

    /** @return iterable<string, array{MailEncryption, string, array<string, string>}> */
    public static function encryptions(): iterable
    {
        yield 'SSL' => [MailEncryption::Ssl, 'smtps', []];
        yield 'STARTTLS is required, not just tried' => [MailEncryption::StartTls, 'smtp', ['require_tls' => 'true']];
        yield 'none' => [MailEncryption::None, 'smtp', ['auto_tls' => 'false']];
    }

    public function testAPasswordThatCannotBeReadIsAMailError(): void
    {
        $server = $this->server(MailEncryption::Ssl, (new OpenSslSecretBox('old'))->encrypt('p@ss'));

        $this->expectException(TransportExceptionInterface::class);
        $this->transport($server)->send($this->email());
    }

    private function email(): Email
    {
        return (new Email())->to('ana@example.com')->subject('Hola')->text('Hola');
    }

    private function server(MailEncryption $encryption, ?string $password = null): MailServer
    {
        return new MailServer('mail.example.com', 2525, $encryption, 'obra@example.com', $password ?? (new OpenSslSecretBox('secret'))->encrypt('p@ss'), 'no-reply@example.com', 'Obras');
    }

    private function transport(?MailServer $server): ConfiguredTransport
    {
        $servers = self::createStub(MailServerRepository::class);
        $servers->method('current')->willReturn($server);
        $factory = self::createStub(TransportFactoryInterface::class);
        $factory->method('supports')->willReturn(true);
        $factory->method('create')->willReturnCallback(function (Dsn $dsn): TransportInterface {
            $this->connections[] = $dsn;

            return $this->recorder('saved');
        });

        return new ConfiguredTransport($this->recorder('env'), $servers, new OpenSslSecretBox('secret'), new Transport([$factory]));
    }

    private function recorder(string $name): TransportInterface
    {
        $transport = self::createStub(TransportInterface::class);
        $transport->method('send')->willReturnCallback(function (RawMessage $message, ?Envelope $envelope = null) use ($name): ?SentMessage {
            $this->sent[] = [$name, $message];

            return null;
        });

        return $transport;
    }
}
