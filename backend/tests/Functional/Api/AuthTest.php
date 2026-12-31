<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Identity\Infrastructure\Security\SecurityUser;
use App\Tests\Functional\ApiTestCase;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Component\Clock\Clock;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\Messenger\Envelope;
use Symfony\Component\Messenger\Transport\InMemory\InMemoryTransport;

final class AuthTest extends ApiTestCase
{
    public function testAnEmailedLinkSignsInWhateverTheEmailsCase(): void
    {
        $this->createUser('pm@example.com');

        $this->request('POST', '/api/login', ['email' => 'PM@example.com']);
        $this->assertStatus(204);
        self::assertSame([], $this->queued());
        $emails = $this->sentEmails();
        self::assertCount(1, $emails);
        self::assertSame('pm@example.com', $emails[0]->getTo()[0]->getAddress());
        self::assertSame('Tu enlace para ingresar', $emails[0]->getSubject());
        self::assertSame(1, preg_match('#href="https?://[^/"]+(/login/link\?[^"]+)"#', (string) $emails[0]->getHtmlBody(), $match));
        $path = html_entity_decode($match[1]);

        $data = $this->json('POST', '/api'.$path);
        $this->assertStatus(200);
        self::assertSame('pm@example.com', $data['email']);
        self::assertFalse($data['admin']);
        self::assertSame([], $data['memberships']);
        self::assertNull($data['impersonator']);
        $this->request('GET', '/api/me');
        $this->assertStatus(200);
    }

    public function testTheAnswerDoesNotRevealWhoHasAnActiveAccount(): void
    {
        $this->createUser('old@example.com', active: false);

        foreach (['old@example.com', 'nobody@example.com'] as $email) {
            self::assertNull($this->request('POST', '/api/login', ['email' => $email]));
            $this->assertStatus(204);
            self::assertSame([], $this->sentEmails());
            self::assertSame([], $this->queued());
        }
    }

    public function testALinkWorksOnlyOnce(): void
    {
        $link = $this->loginLink($this->createUser('pm@example.com'));
        $this->request('POST', $link);
        $this->assertStatus(200);
        $this->client->restart();

        $this->request('POST', $link);

        $this->assertError(401, 'invalid_login_link');
        $this->request('GET', '/api/me');
        $this->assertStatus(401);
    }

    public function testALinkExpiresAfterFifteenMinutes(): void
    {
        $user = $this->createUser('pm@example.com');
        Clock::set($clock = new MockClock());
        $inTime = $this->loginLink($user);
        $clock->sleep(14 * 60);
        $late = $this->loginLink($user);
        $this->request('POST', $inTime);
        $this->assertStatus(200);
        $this->client->restart();

        $clock->sleep(15 * 60 + 1);
        $this->request('POST', $late);

        $this->assertError(401, 'invalid_login_link');
    }

    public function testALinkIsForItsOwnUserOnly(): void
    {
        $link = $this->loginLink($this->createUser('pm@example.com'));
        $this->createUser('admin@example.com', superAdmin: true);

        $this->request('POST', str_replace('user=pm@', 'user=admin@', $link, $replaced));
        self::assertSame(1, $replaced);
        $this->assertError(401, 'invalid_login_link');

        $this->request('POST', '/api/login/link');
        $this->assertError(401, 'invalid_login_link');
    }

    public function testALinkStopsWorkingWhenTheAccountIsDisabledOrItsEmailChanges(): void
    {
        $admin = $this->createUser('admin@example.com', admin: true);
        $disabled = $this->createUser('old@example.com');
        $moved = $this->createUser('pm@example.com');
        $links = [$this->loginLink($disabled), $this->loginLink($moved)];
        $disabled->changeAccess($admin, active: false);
        $moved->changeEmail('new@example.com');
        $this->em->flush();

        foreach ($links as $link) {
            $this->request('POST', $link);
            $this->assertStatus(401);
        }
    }

    public function testOpeningTheLinkOrPostingItFromAnotherSiteDoesNotUseIt(): void
    {
        $link = $this->loginLink($this->createUser('pm@example.com'));

        $this->request('GET', $link);
        $this->assertStatus(405);
        $this->request('POST', $link, csrfHeader: false);
        $this->assertError(403, 'csrf_header_missing');

        $this->request('POST', $link);
        $this->assertStatus(200);
    }

    public function testAskingForLinksIsLimitedWhetherOrNotTheAccountExists(): void
    {
        $this->createUser('pm@example.com');

        foreach (['pm@example.com', 'nobody@example.com'] as $email) {
            for ($i = 0; $i < 5; ++$i) {
                $this->request('POST', '/api/login', ['email' => $email]);
                $this->assertStatus(204);
            }
            $this->request('POST', '/api/login', ['email' => strtoupper($email)]);
            $this->assertError(429, 'too_many_attempts');
        }
    }

    public function testAskingForALinkNeedsAnEmail(): void
    {
        $this->request('POST', '/api/login', ['email' => 'not-an-email']);
        $this->assertError(422, 'validation_failed');

        $this->request('POST', '/api/login', []);
        $this->assertError(422, 'validation_failed');
    }

    public function testTheCommandLinePrintsALinkForAnActiveUser(): void
    {
        $this->createUser('pm@example.com');
        $this->createUser('old@example.com', active: false);
        $command = new CommandTester((new Application(self::$kernel ?? throw new \LogicException()))->find('app:login-link'));

        self::assertSame(1, $command->execute(['email' => 'old@example.com']));
        self::assertSame(0, $command->execute(['email' => 'pm@example.com']));

        self::assertSame(1, preg_match('#https?://[^/\s]+(/login/link\?\S+)#', $command->getDisplay(), $match));
        $this->request('POST', '/api'.$match[1]);
        $this->assertStatus(200);
    }

    public function testASessionFromWhenThereWerePasswordsStillLoads(): void
    {
        $user = SecurityUser::fromUser($this->createUser('pm@example.com'));
        $class = SecurityUser::class;
        $property = "\0$class\0password";
        $old = preg_replace_callback('/^O:\d+:"[^"]+":(\d+):\{/', static fn (array $m): string => \sprintf('O:%d:"%s":%d:{s:%d:"%s";s:4:"hash";', \strlen($class), $class, (int) $m[1] + 1, \strlen($property), $property), serialize($user));

        $loaded = unserialize((string) $old);

        self::assertInstanceOf(SecurityUser::class, $loaded);
        self::assertTrue($loaded->isEqualTo($user));
    }

    public function testTheApiNeedsASession(): void
    {
        $this->request('GET', '/api/me');

        $this->assertError(401, 'authentication_required');
    }

    public function testLoggingOutEndsTheSession(): void
    {
        $this->signIn($this->createUser('pm@example.com'));

        $this->request('POST', '/api/logout');
        $this->assertStatus(204);

        $this->request('GET', '/api/me');
        $this->assertStatus(401);
    }

    /**
     * The emails the last request sent itself.
     *
     * @return list<TemplatedEmail>
     */
    private function sentEmails(): array
    {
        $emails = [];
        foreach (self::getMailerEvents() as $event) {
            self::assertFalse($event->isQueued());
            $email = $event->getMessage();
            self::assertInstanceOf(TemplatedEmail::class, $email);
            $emails[] = $email;
        }

        return $emails;
    }

    /** @return list<Envelope> */
    private function queued(): array
    {
        return array_values(self::service(InMemoryTransport::class, 'messenger.transport.async')->getSent());
    }
}
