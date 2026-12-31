<?php

declare(strict_types=1);

namespace App\Settings\Domain\Model;

use App\Shared\Domain\Model\Audited;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * The SMTP server that sends the app's emails, when it is set in Configuración: one row or none. With none, the
 * emails go through MAILER_DSN. The password is stored encrypted (Port\SecretBox) and never leaves the server.
 */
#[ORM\Entity]
#[ORM\Table(name: 'mail_server')]
class MailServer implements Audited
{
    public const ID = 1;

    #[ORM\Id]
    #[ORM\Column]
    private int $id = self::ID;

    /** @param string|null $password encrypted; its name keeps it out of the audit trail */
    public function __construct(
        #[ORM\Column(length: 255)]
        private string $host,
        #[ORM\Column]
        private int $port,
        #[ORM\Column(length: 10, enumType: MailEncryption::class)]
        private MailEncryption $encryption,
        #[ORM\Column(length: 180, nullable: true)]
        private ?string $username,
        #[ORM\Column(type: Types::TEXT, nullable: true)]
        private ?string $password,
        #[ORM\Column(length: 180)]
        private string $fromAddress,
        #[ORM\Column(length: 100)]
        private string $fromName,
    ) {
    }

    public function change(string $host, int $port, MailEncryption $encryption, ?string $username, ?string $password, string $fromAddress, string $fromName): void
    {
        $this->host = $host;
        $this->port = $port;
        $this->encryption = $encryption;
        $this->username = $username;
        $this->password = $password;
        $this->fromAddress = $fromAddress;
        $this->fromName = $fromName;
    }

    /** Whether the stored password was given for this server and user. It is never sent to another one. */
    public function isAccount(string $host, ?string $username): bool
    {
        return strtolower($host) === strtolower($this->host) && $username === $this->username;
    }

    public function getId(): int
    {
        return $this->id;
    }

    public function getHost(): string
    {
        return $this->host;
    }

    public function getPort(): int
    {
        return $this->port;
    }

    public function getEncryption(): MailEncryption
    {
        return $this->encryption;
    }

    public function getUsername(): ?string
    {
        return $this->username;
    }

    public function getPassword(): ?string
    {
        return $this->password;
    }

    public function getFromAddress(): string
    {
        return $this->fromAddress;
    }

    public function getFromName(): string
    {
        return $this->fromName;
    }

    public function auditProjectId(): ?int
    {
        return null;
    }
}
