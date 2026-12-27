<?php

declare(strict_types=1);

namespace App\Identity\UI\Http\Controller;

use App\Identity\Application\Command\RequestLoginLink;
use App\Identity\Domain\Model\User;
use App\Identity\UI\Http\Input\LoginInput;
use App\Identity\UI\Http\Output\CurrentUserOutput;
use App\Identity\UI\Http\Presenter\CurrentUserPresenter;
use App\Shared\Application\Bus\CommandBus;
use App\Shared\Application\Security\Actor;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[OA\Tag(name: 'Auth')]
final class AuthController extends AbstractController
{
    public function __construct(
        private readonly CurrentUserPresenter $presenter,
        private readonly TokenStorageInterface $tokens,
    ) {
    }

    /**
     * Ask for a sign-in link by email. The answer is the same whether or not the email has an active account, so it
     * does not reveal who has one. Limited per email and address, and per address.
     */
    #[Route('/api/login', name: 'api_login', methods: ['POST'])]
    #[OA\Response(response: 204, description: 'If the email has an active account, its link is on the way')]
    #[OA\Response(response: 422, description: 'validation_failed', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    #[OA\Response(response: 429, description: 'too_many_attempts', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function login(
        #[MapRequestPayload] LoginInput $input,
        Request $request,
        CommandBus $bus,
        #[Autowire(service: 'limiter.login_link_email')] RateLimiterFactoryInterface $perEmail,
        #[Autowire(service: 'limiter.login_link_ip')] RateLimiterFactoryInterface $perIp,
    ): Response {
        $ip = (string) $request->getClientIp();
        $email = User::normalizeEmail($input->email);
        if (!$perEmail->create($email.'|'.$ip)->consume()->isAccepted() || !$perIp->create($ip)->consume()->isAccepted()) {
            throw new TooManyRequestsHttpException(message: 'too_many_attempts');
        }

        $bus->dispatch(new RequestLoginLink($email));

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    /** Sign in with the emailed link's parameters (session cookie). Handled by the login_link authenticator. */
    #[Route('/api/login/link', name: 'api_login_link', methods: ['POST'])]
    #[OA\Parameter(name: 'user', in: 'query', required: true, schema: new OA\Schema(type: 'string'))]
    #[OA\Parameter(name: 'expires', in: 'query', required: true, schema: new OA\Schema(type: 'string'))]
    #[OA\Parameter(name: 'hash', in: 'query', required: true, schema: new OA\Schema(type: 'string'))]
    #[OA\Response(response: 200, description: 'The signed-in user', content: new Model(type: CurrentUserOutput::class))]
    #[OA\Response(response: 401, description: 'invalid_login_link (expired, already used or not valid) or account_disabled', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function loginLink(): never
    {
        throw new \LogicException('Handled by the firewall.');
    }

    /** Sign out. Intercepted by the firewall's logout listener. */
    #[Route('/api/logout', name: 'api_logout', methods: ['POST'])]
    #[OA\Response(response: 204, description: 'Signed out')]
    public function logout(): never
    {
        throw new \LogicException('Handled by the firewall.');
    }

    #[Route('/api/me', name: 'api_me', methods: ['GET'])]
    #[OA\Response(response: 200, description: 'The signed-in user', content: new Model(type: CurrentUserOutput::class))]
    public function me(#[CurrentUser] Actor $actor): JsonResponse
    {
        return $this->json($this->presenter->present($actor, $this->tokens->getToken()));
    }

    /**
     * "Ver como": POST /api/impersonate?_switch_user=<email|_exit> is handled by the firewall (switch_user), which
     * then redirects here without the parameter; the answer is the new current user.
     */
    #[Route('/api/impersonate', name: 'api_impersonate', methods: ['GET', 'POST'])]
    #[OA\Parameter(name: '_switch_user', in: 'query', required: false, description: 'Email of the user to view as, or _exit')]
    #[OA\Response(response: 200, description: 'The user now signed in', content: new Model(type: CurrentUserOutput::class))]
    #[OA\Response(response: 302, description: 'Switched; follow to GET /api/impersonate')]
    #[OA\Response(response: 403, description: 'switch_user_not_allowed, or not allowed to view as that user', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function impersonate(#[CurrentUser] Actor $actor): JsonResponse
    {
        return $this->json($this->presenter->present($actor, $this->tokens->getToken()));
    }
}
