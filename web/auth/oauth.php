<?php
require_once '../../private/includes/init.php';

// Get OAuth provider
$provider = $_GET['provider'] ?? '';
if (!in_array($provider, ['google', 'facebook', 'github'])) {
    setFlashMessage('error', 'Invalid OAuth provider');
    redirect('/auth/login.php');
}

// Load OAuth configuration
$oauthConfig = require PRIVATE_PATH . '/config/oauth.php';

if (!isset($oauthConfig[$provider])) {
    setFlashMessage('error', 'OAuth provider not configured');
    redirect('/auth/login.php');
}

// Create provider instance
try {
    switch ($provider) {
        case 'google':
            $providerInstance = new League\OAuth2\Client\Provider\Google([
                'clientId'     => $oauthConfig['google']['client_id'],
                'clientSecret' => $oauthConfig['google']['client_secret'],
                'redirectUri'  => $oauthConfig['google']['redirect_uri'],
                'scopes'       => $oauthConfig['google']['scopes']
            ]);
            break;

        case 'facebook':
            $providerInstance = new League\OAuth2\Client\Provider\Facebook([
                'clientId'     => $oauthConfig['facebook']['client_id'],
                'clientSecret' => $oauthConfig['facebook']['client_secret'],
                'redirectUri'  => $oauthConfig['facebook']['redirect_uri'],
                'graphApiVersion' => 'v12.0'
            ]);
            break;

        case 'github':
            $providerInstance = new League\OAuth2\Client\Provider\Github([
                'clientId'     => $oauthConfig['github']['client_id'],
                'clientSecret' => $oauthConfig['github']['client_secret'],
                'redirectUri'  => $oauthConfig['github']['redirect_uri']
            ]);
            break;
    }

    // If we don't have an authorization code then get one
    if (!isset($_GET['code'])) {
        // Fetch the authorization URL from the provider
        $authUrl = $providerInstance->getAuthorizationUrl();

        // Save state for CSRF protection
        $_SESSION['oauth2state'] = $providerInstance->getState();

        // Redirect to authorization URL
        header('Location: ' . $authUrl);
        exit;
    }

    // Check given state against previously stored one to mitigate CSRF attack
    if (empty($_GET['state']) || ($_GET['state'] !== $_SESSION['oauth2state'])) {
        unset($_SESSION['oauth2state']);
        setFlashMessage('error', 'Invalid OAuth state');
        redirect('/auth/login.php');
    }

    // Try to get an access token (using the authorization code grant)
    $token = $providerInstance->getAccessToken('authorization_code', [
        'code' => $_GET['code']
    ]);

    // Get resource owner details
    $user = $providerInstance->getResourceOwner($token);
    $userData = $user->toArray();

    // Extract user information based on provider
    $email = null;
    $name = null;
    $oauthId = null;

    switch ($provider) {
        case 'google':
            $email = $userData['email'] ?? null;
            $name = $userData['name'] ?? null;
            $oauthId = $userData['id'] ?? null;
            break;

        case 'facebook':
            $email = $userData['email'] ?? null;
            $name = $userData['name'] ?? null;
            $oauthId = $userData['id'] ?? null;
            break;

        case 'github':
            $email = $userData['email'] ?? null;
            $name = $userData['name'] ?? $userData['login'] ?? null;
            $oauthId = $userData['id'] ?? null;
            break;
    }

    // Verify we have the necessary information
    if (!$email || !$oauthId) {
        setFlashMessage('error', 'Could not retrieve email from ' . ucfirst($provider));
        redirect('/auth/login.php');
    }

    // Register or login the user via OAuth
    $userId = oauthLogin($pdo, $email, $provider, $oauthId, $name);

    if ($userId) {
        // Set user session
        $_SESSION['user_id'] = $userId;

        setFlashMessage('success', 'You have been logged in successfully via ' . ucfirst($provider));
        redirect('/');
    } else {
        setFlashMessage('error', 'OAuth login failed');
        redirect('/auth/login.php');
    }

} catch (\Exception $e) {
    // If we have a fallback mode enabled, we can log the error and show a message
    error_log('OAuth error: ' . $e->getMessage());

    setFlashMessage('error', 'Authentication error: ' . $e->getMessage());
    redirect('/auth/login.php');
}
