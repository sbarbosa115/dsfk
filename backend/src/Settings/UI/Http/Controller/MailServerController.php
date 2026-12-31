<?php

declare(strict_types=1);

namespace App\Settings\UI\Http\Controller;

use App\Settings\Application\Command\RemoveMailServer;
use App\Settings\Application\Command\SaveMailServer;
use App\Settings\Application\Port\MailTester;
use App\Settings\Domain\Repository\MailServerRepository;
use App\Settings\UI\Http\Input\MailServerInput;
use App\Settings\UI\Http\Output\MailServerOutput;
use App\Settings\UI\Http\Output\MailTestOutput;
use App\Shared\Application\Bus\CommandBus;
use Nelmio\ApiDocBundle\Attribute\Model;
use OpenApi\Attributes as OA;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * The mail server. Super admins only, not every admin: sign-in links travel through it, so whoever chooses it could
 * read anyone's link and sign in as them.
 */
#[Route('/api/settings/mail')]
#[IsGranted('ROLE_SUPER_ADMIN')]
#[OA\Tag(name: 'Settings')]
final class MailServerController extends AbstractController
{
    public function __construct(private readonly MailServerRepository $servers)
    {
    }

    /** The saved mail server, without its password. Super admin only. */
    #[Route('', name: 'api_mail_server_show', methods: ['GET'])]
    #[OA\Response(response: 200, description: 'The mail server', content: new Model(type: MailServerOutput::class))]
    #[OA\Response(response: 403, description: 'Not a super admin', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function show(): JsonResponse
    {
        return $this->json(MailServerOutput::from($this->servers->current()));
    }

    /** Send the emails through this server from now on. Super admin only. */
    #[Route('', name: 'api_mail_server_save', methods: ['PUT'])]
    #[OA\Response(response: 200, description: 'The mail server', content: new Model(type: MailServerOutput::class))]
    #[OA\Response(response: 403, description: 'Not a super admin', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    #[OA\Response(response: 422, description: 'validation_failed', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function save(#[MapRequestPayload] MailServerInput $input, CommandBus $bus): JsonResponse
    {
        $bus->dispatch(new SaveMailServer(
            $input->host,
            $input->port,
            $input->encryption,
            '' === $input->username ? null : $input->username,
            '' === $input->password ? null : $input->password,
            $input->fromAddress,
            $input->fromName,
        ));

        return $this->show();
    }

    /** Forget the saved server and go back to MAILER_DSN. Super admin only. */
    #[Route('', name: 'api_mail_server_remove', methods: ['DELETE'])]
    #[OA\Response(response: 200, description: 'No mail server saved', content: new Model(type: MailServerOutput::class))]
    #[OA\Response(response: 403, description: 'Not a super admin', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function remove(CommandBus $bus): JsonResponse
    {
        $bus->dispatch(new RemoveMailServer());

        return $this->show();
    }

    /** Email the signed-in super admin now, without the queue, through the server in use. */
    #[Route('/test', name: 'api_mail_server_test', methods: ['POST'])]
    #[OA\Response(response: 200, description: 'The mail server took the email', content: new Model(type: MailTestOutput::class))]
    #[OA\Response(response: 403, description: 'Not a super admin', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    #[OA\Response(response: 422, description: 'mail_test_failed, with the server\'s answer in `detail`', content: new OA\JsonContent(ref: '#/components/schemas/Error'))]
    public function test(#[CurrentUser] UserInterface $user, MailTester $tester): JsonResponse
    {
        $tester->sendTo($user->getUserIdentifier());

        return $this->json(new MailTestOutput($user->getUserIdentifier()));
    }
}
