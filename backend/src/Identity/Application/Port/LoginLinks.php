<?php

declare(strict_types=1);

namespace App\Identity\Application\Port;

use App\Identity\Domain\Model\User;

/** Signed links that sign a user in: once, and only for a few minutes. */
interface LoginLinks
{
    /** The app's path for a new link, e.g. "/login/link?user=…". */
    public function pathFor(User $user): string;
}
