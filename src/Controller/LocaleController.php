<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class LocaleController extends AbstractController
{
    #[Route('/locale/{locale}', name: 'app_set_locale', requirements: ['locale' => 'fr|en'])]
    public function setLocale(string $locale, Request $request): RedirectResponse
    {
        $session = $request->getSession();
        if ($session !== null) {
            $session->set('_locale', $locale);
        }

        $request->setLocale($locale);

        $redirect = (string) $request->query->get('redirect', '');
        if ($redirect !== '') {
            return new RedirectResponse($redirect);
        }

        return $this->redirectToRoute('homepage');
    }
}
