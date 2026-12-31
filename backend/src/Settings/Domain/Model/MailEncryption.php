<?php

declare(strict_types=1);

namespace App\Settings\Domain\Model;

/** How the connection to the mail server is protected. */
enum MailEncryption: string
{
    /** Encrypted from the start (usually port 465). */
    case Ssl = 'SSL';
    /** Upgraded with STARTTLS, and refused if the server cannot (usually port 587). */
    case StartTls = 'STARTTLS';
    /** Plain text: only for a server on this machine or a private network. */
    case None = 'NONE';
}
