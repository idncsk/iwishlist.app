<?php
// OAuth configuration
return [
    'google' => [
        'client_id' => getenv('GOOGLE_CLIENT_ID'),
        'client_secret' => getenv('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => getenv('APP_URL') . '/auth/callback.php?provider=google',
        'scopes' => ['email', 'profile']
    ],
    'facebook' => [
        'client_id' => getenv('FACEBOOK_APP_ID'),
        'client_secret' => getenv('FACEBOOK_APP_SECRET'),
        'redirect_uri' => getenv('APP_URL') . '/auth/callback.php?provider=facebook',
        'scopes' => ['email']
    ],
    'github' => [
        'client_id' => getenv('GITHUB_CLIENT_ID'),
        'client_secret' => getenv('GITHUB_CLIENT_SECRET'),
        'redirect_uri' => getenv('APP_URL') . '/auth/callback.php?provider=github',
        'scopes' => ['user:email']
    ]
];
