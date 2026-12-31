<?php

declare(strict_types=1);

namespace App\Settings\Infrastructure\Persistence;

use App\Settings\Domain\Model\MailServer;
use App\Settings\Domain\Repository\MailServerRepository;
use Doctrine\ORM\EntityManagerInterface;

final readonly class DoctrineMailServerRepository implements MailServerRepository
{
    public function __construct(private EntityManagerInterface $em)
    {
    }

    public function current(): ?MailServer
    {
        return $this->em->find(MailServer::class, MailServer::ID);
    }

    public function add(MailServer $server): void
    {
        $this->em->persist($server);
    }

    public function remove(MailServer $server): void
    {
        $this->em->remove($server);
    }
}
