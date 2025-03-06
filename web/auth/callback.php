<?php
require_once '../../private/includes/init.php';

// This file is the redirect target for OAuth providers
// It simply forwards the request to the oauth.php handler
// which will process the authorization code

$provider = $_GET['provider'] ?? '';
if (!in_array($provider, ['google', 'facebook', 'github'])) {
    setFlashMessage('error', 'Invalid OAuth provider');
    redirect('/auth/login.php');
}

// Forward to the OAuth handler with all parameters
$queryParams = $_GET;
$queryString = http_build_query($queryParams);
redirect('/auth/oauth.php?' . $queryString);
