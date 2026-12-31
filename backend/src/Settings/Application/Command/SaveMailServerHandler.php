<?php

declare(strict_types=1);

namespace App\Settings\Application\Command;

use App\Settings\Application\Port\SecretBox;
use App\Settings\Domain\Model\MailServer;
use App\Settings\Domain\Repository\MailServerRepository;
use App\Shared\Application\Bus\CommandHandler;
use App\Shared\Domain\Error\InvalidValue;

final readonly class SaveMailServerHandler implements CommandHandler
{
    public function __construct(private MailServerRepository $servers, private SecretBox $secrets)
    {
    }

    public function __invoke(SaveMailServer $command): void
    {
        $server = $this->servers->current();
        $password = $this->password($command, $server);
        if (null === $server) {
            $this->servers->add(new MailServer($command->host, $command->port, $command->encryption, $command->username, $password, $command->fromAddress, $command->fromName));

            return;
        }

        $server->change($command->host, $command->port, $command->encryption, $command->username, $password, $command->fromAddress, $command->fromName);
    }

    /** The password to store, encrypted. The stored one stays only for the same server and user. */
    private function password(SaveMailServer $command, ?MailServer $server): ?string
    {
        if (null === $command->username) {
            return null;
        }
        if (null !== $command->password) {
            return $this->secrets->encrypt($command->password);
        }
        if (null === $server?->getPassword()) {
            throw InvalidValue::field('password', 'Type the password.');
        }
        if (!$server->isAccount($command->host, $command->username)) {
            throw InvalidValue::field('password', 'Type the password again: the server or the user changed.');
        }

        return $server->getPassword();
    }
}
