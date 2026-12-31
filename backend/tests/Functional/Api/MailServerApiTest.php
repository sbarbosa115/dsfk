<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Settings\Application\Port\SecretBox;
use App\Settings\Infrastructure\Mail\ConfiguredTransport;
use App\Tests\Functional\ApiTestCase;
use Symfony\Component\Mailer\Transport\TransportInterface;

final class MailServerApiTest extends ApiTestCase
{
    private const SERVER = [
        'host' => 'mail.example.com',
        'port' => 587,
        'encryption' => 'STARTTLS',
        'username' => 'obra@example.com',
        'password' => 'p@ss-one',
        'fromAddress' => 'no-reply@example.com',
        'fromName' => 'Obras',
    ];

    public function testASuperAdminSavesItAndThePasswordNeverComesBack(): void
    {
        $this->loginAsSuperAdmin();
        self::assertFalse($this->json('GET', '/api/settings/mail')['configured']);

        $saved = $this->json('PUT', '/api/settings/mail', self::SERVER);

        $this->assertStatus(200);
        self::assertSame([
            'configured' => true,
            'host' => 'mail.example.com',
            'port' => 587,
            'encryption' => 'STARTTLS',
            'username' => 'obra@example.com',
            'hasPassword' => true,
            'fromAddress' => 'no-reply@example.com',
            'fromName' => 'Obras',
        ], $saved);
        self::assertSame($saved, $this->json('GET', '/api/settings/mail'));
        self::assertSame('p@ss-one', $this->storedPassword());

        $audit = (string) json_encode($this->em->getConnection()->fetchAllAssociative("SELECT * FROM audit_log WHERE entity_type = 'MailServer'"));
        self::assertStringContainsString('mail.example.com', $audit);
        self::assertStringNotContainsString('p@ss-one', $audit);
        self::assertStringNotContainsString((string) $this->em->getConnection()->fetchOne('SELECT password FROM mail_server'), stripslashes($audit));
    }

    public function testThePasswordStaysUnlessTheServerOrTheUserChanges(): void
    {
        $this->loginAsSuperAdmin();
        $this->json('PUT', '/api/settings/mail', self::SERVER);

        $this->json('PUT', '/api/settings/mail', ['password' => '', 'port' => 465, 'encryption' => 'SSL'] + self::SERVER);
        $this->assertStatus(200);
        self::assertSame('p@ss-one', $this->storedPassword());

        foreach ([['host' => 'evil.example.net'], ['username' => 'other@example.com']] as $change) {
            $data = $this->json('PUT', '/api/settings/mail', $change + ['password' => ''] + self::SERVER);
            $this->assertStatus(422);
            self::assertSame(['password' => ['Escribe la contraseña de nuevo: cambió el servidor o el usuario.']], $data['violations']);
        }

        $data = $this->json('PUT', '/api/settings/mail', ['username' => ''] + self::SERVER);
        self::assertSame([null, false], [$data['username'], $data['hasPassword']], 'no user, no password');
    }

    public function testInvalidValuesAreRefusedFieldByField(): void
    {
        $this->loginAsSuperAdmin();

        $data = $this->json('PUT', '/api/settings/mail', ['host' => 'smtp://mail', 'port' => 0, 'fromAddress' => 'nope', 'fromName' => ''] + self::SERVER);

        $this->assertStatus(422);
        self::assertEqualsCanonicalizing(['host', 'port', 'fromAddress', 'fromName'], array_keys($data['violations']));
        $this->json('PUT', '/api/settings/mail', ['password' => ''] + self::SERVER);
        $this->assertError(422, 'validation_failed');
    }

    public function testRemovingItGoesBackToTheServersOwnConfiguration(): void
    {
        $this->loginAsSuperAdmin();
        $this->json('PUT', '/api/settings/mail', self::SERVER);

        self::assertFalse($this->json('DELETE', '/api/settings/mail')['configured']);
        self::assertFalse($this->json('GET', '/api/settings/mail')['configured']);
    }

    /** Sign-in links travel through the mail server: an ordinary admin could redirect a super admin's. */
    public function testAnOrdinaryAdminCannotSeeOrChangeIt(): void
    {
        $this->loginAs($this->createUser('admin@example.com', admin: true));

        foreach ([['GET', ''], ['PUT', ''], ['DELETE', ''], ['POST', '/test']] as [$method, $path]) {
            $this->request($method, '/api/settings/mail'.$path, 'PUT' === $method ? self::SERVER : null);
            $this->assertStatus(403);
        }
    }

    public function testTheTestEmailGoesToThePersonAndTellsWhatTheServerAnswered(): void
    {
        $this->loginAsSuperAdmin();

        self::assertSame(['sentTo' => 'super@example.com'], $this->json('POST', '/api/settings/mail/test'));
        self::assertEmailCount(1);

        // Nothing listens on port 1.
        $this->json('PUT', '/api/settings/mail', ['host' => '127.0.0.1', 'port' => 1, 'encryption' => 'NONE'] + self::SERVER);
        $data = $this->json('POST', '/api/settings/mail/test');
        $this->assertError(422, 'mail_test_failed');
        self::assertStringContainsString('127.0.0.1:1', $data['detail']);
    }

    public function testEveryEmailGoesThroughIt(): void
    {
        self::assertSame(ConfiguredTransport::class, self::service(TransportInterface::class)::class);
    }

    private function loginAsSuperAdmin(): void
    {
        $this->loginAs($this->createUser('super@example.com', superAdmin: true));
    }

    private function storedPassword(): string
    {
        return self::service(SecretBox::class)->decrypt((string) $this->em->getConnection()->fetchOne('SELECT password FROM mail_server'));
    }
}
