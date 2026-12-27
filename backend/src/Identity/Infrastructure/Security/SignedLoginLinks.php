<?php

declare(strict_types=1);

namespace App\Identity\Infrastructure\Security;

use App\Identity\Application\Port\LoginLinks;
use App\Identity\Domain\Model\User;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Security\Http\LoginLink\LoginLinkHandlerInterface;

/**
 * Symfony's login links (security.yaml, `login_link`). Symfony's URL is the API endpoint that signs in; the email
 * leads to the app's page instead, which asks for a click before calling it: mail scanners open every link, and
 * that would use it up.
 */
final readonly class SignedLoginLinks implements LoginLinks
{
    public function __construct(
        #[Autowire(service: 'security.authenticator.login_link_handler.main')] private LoginLinkHandlerInterface $handler,
    ) {
    }

    public function pathFor(User $user): string
    {
        $url = $this->handler->createLoginLink(SecurityUser::fromUser($user))->getUrl();

        return '/login/link?'.parse_url($url, \PHP_URL_QUERY);
    }
}
