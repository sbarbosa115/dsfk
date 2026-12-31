<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261231005718 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The mail server set in Configuración';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE mail_server (id INT NOT NULL, host VARCHAR(255) NOT NULL, port INT NOT NULL, encryption VARCHAR(10) NOT NULL, username VARCHAR(180) DEFAULT NULL, password LONGTEXT DEFAULT NULL, from_address VARCHAR(180) NOT NULL, from_name VARCHAR(100) NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE mail_server');
    }
}
