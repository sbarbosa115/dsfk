<?php

declare(strict_types=1);

namespace App\Tests\Unit\Settings;

use App\Settings\Infrastructure\Security\OpenSslSecretBox;
use PHPUnit\Framework\TestCase;

final class OpenSslSecretBoxTest extends TestCase
{
    public function testASecretComesBackAndIsNeverStoredTheSameWayTwice(): void
    {
        $box = new OpenSslSecretBox('app-secret');

        $encrypted = $box->encrypt('p@ss ñ');

        self::assertSame('p@ss ñ', $box->decrypt($encrypted));
        self::assertNotSame($encrypted, $box->encrypt('p@ss ñ'));
        self::assertStringNotContainsString('p@ss', (string) base64_decode($encrypted, true));
    }

    public function testAnotherAppSecretCannotReadIt(): void
    {
        $encrypted = (new OpenSslSecretBox('app-secret'))->encrypt('p@ss');

        $this->expectException(\RuntimeException::class);
        (new OpenSslSecretBox('another'))->decrypt($encrypted);
    }

    public function testItRefusesToWorkWithoutAnAppSecret(): void
    {
        $this->expectExceptionMessage('APP_SECRET is empty.');
        (new OpenSslSecretBox(''))->encrypt('p@ss');
    }
}
