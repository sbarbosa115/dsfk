<?php

declare(strict_types=1);

namespace App\Settings\UI\Http\Input;

use App\Settings\Domain\Model\MailEncryption;
use Symfony\Component\Validator\Constraints as Assert;

final class MailServerInput
{
    public function __construct(
        #[Assert\NotBlank]
        #[Assert\Length(max: 255)]
        #[Assert\Hostname(requireTld: false)]
        public string $host = '',
        #[Assert\Range(min: 1, max: 65535)]
        public int $port = 465,
        public MailEncryption $encryption = MailEncryption::Ssl,
        /** Empty: the server takes emails without signing in. */
        #[Assert\Length(max: 180)]
        public ?string $username = null,
        /** Empty: keep the stored one. Asked again when the server or the user changes. */
        #[Assert\Length(max: 255)]
        #[\SensitiveParameter]
        public ?string $password = null,
        #[Assert\NotBlank]
        #[Assert\Email]
        #[Assert\Length(max: 180)]
        public string $fromAddress = '',
        #[Assert\NotBlank]
        #[Assert\Length(max: 100)]
        public string $fromName = '',
    ) {
    }
}
