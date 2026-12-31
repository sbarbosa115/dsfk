<?php

declare(strict_types=1);

namespace App\Settings\Infrastructure\Security;

use App\Settings\Application\Port\SecretBox;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** AES-256-GCM with a key derived from APP_SECRET: changing APP_SECRET means typing the secrets again. */
final readonly class OpenSslSecretBox implements SecretBox
{
    private const CIPHER = 'aes-256-gcm';
    private const NONCE_BYTES = 12;
    private const TAG_BYTES = 16;

    private string $key;

    public function __construct(#[Autowire('%env(APP_SECRET)%')] #[\SensitiveParameter] string $appSecret)
    {
        // An empty secret would mean a key anyone can derive.
        $this->key = '' === $appSecret ? '' : hash_hkdf('sha256', $appSecret, 32, 'settings.secret_box');
    }

    public function encrypt(#[\SensitiveParameter] string $secret): string
    {
        $nonce = random_bytes(self::NONCE_BYTES);
        $tag = '';
        $encrypted = openssl_encrypt($secret, self::CIPHER, $this->key(), \OPENSSL_RAW_DATA, $nonce, $tag, '', self::TAG_BYTES);
        if (false === $encrypted) {
            throw new \RuntimeException('The secret could not be encrypted.');
        }

        return base64_encode($nonce.$tag.$encrypted);
    }

    public function decrypt(string $encrypted): string
    {
        $raw = base64_decode($encrypted, true);
        $secret = false === $raw || \strlen($raw) < self::NONCE_BYTES + self::TAG_BYTES ? false : openssl_decrypt(
            substr($raw, self::NONCE_BYTES + self::TAG_BYTES),
            self::CIPHER,
            $this->key(),
            \OPENSSL_RAW_DATA,
            substr($raw, 0, self::NONCE_BYTES),
            substr($raw, self::NONCE_BYTES, self::TAG_BYTES),
        );
        if (false === $secret) {
            throw new \RuntimeException('The stored secret cannot be read (did APP_SECRET change?). Type it again.');
        }

        return $secret;
    }

    private function key(): string
    {
        return '' !== $this->key ? $this->key : throw new \RuntimeException('APP_SECRET is empty.');
    }
}
