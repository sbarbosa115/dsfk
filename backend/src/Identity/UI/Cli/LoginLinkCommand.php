<?php

declare(strict_types=1);

namespace App\Identity\UI\Cli;

use App\Identity\Application\Port\LoginLinks;
use App\Identity\Domain\Repository\UserRepository;
use Symfony\Component\Console\Attribute\Argument;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/** The way in when email does not work: whoever runs commands on the server already controls the app. */
#[AsCommand(name: 'app:login-link', description: 'Print a sign-in link for a user (when the email does not arrive).')]
final readonly class LoginLinkCommand
{
    public function __construct(
        private UserRepository $users,
        private LoginLinks $links,
        #[Autowire('%env(APP_URL)%')] private string $appUrl,
    ) {
    }

    public function __invoke(SymfonyStyle $io, #[Argument] string $email): int
    {
        $user = $this->users->findByEmail($email);
        if (null === $user || !$user->isActive()) {
            $io->error('No active user has that email.');

            return Command::FAILURE;
        }

        $io->writeln('Works once, for 15 minutes:');
        $io->writeln(rtrim($this->appUrl, '/').$this->links->pathFor($user));

        return Command::SUCCESS;
    }
}
