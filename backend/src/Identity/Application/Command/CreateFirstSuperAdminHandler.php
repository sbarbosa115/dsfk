<?php

declare(strict_types=1);

namespace App\Identity\Application\Command;

use App\Identity\Domain\Model\User;
use App\Identity\Domain\Repository\UserRepository;
use App\Shared\Application\Bus\CommandHandler;
use App\Shared\Application\Bus\NewId;
use App\Shared\Domain\Error\InvalidValue;
use Psr\Clock\ClockInterface;

final readonly class CreateFirstSuperAdminHandler implements CommandHandler
{
    public function __construct(private UserRepository $users, private ClockInterface $clock)
    {
    }

    public function __invoke(CreateFirstSuperAdmin $command): NewId
    {
        if (null !== $this->users->findByEmail($command->email)) {
            throw new InvalidValue('email_taken');
        }
        $user = User::firstSuperAdmin($command->email, $command->fullName, $this->clock->now());
        $this->users->add($user);

        return NewId::of($user);
    }
}
