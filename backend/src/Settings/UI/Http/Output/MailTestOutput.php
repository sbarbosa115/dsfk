<?php

declare(strict_types=1);

namespace App\Settings\UI\Http\Output;

final readonly class MailTestOutput
{
    public function __construct(public string $sentTo)
    {
    }
}
