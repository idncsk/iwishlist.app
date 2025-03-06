<?php
// OAuth configuration
return [
    'google' => [
        'client_id' => 'YOUR_GOOGLE_CLIENT_ID',
        'client_secret' => 'YOUR_GOOGLE_CLIENT_SECRET',
        'redirect_uri' => 'https://darujmi.sk/auth/callback.php?provider=google',
        'scopes' => ['email', 'profile']
    ],
    'facebook' => [
        'client_id' => 'YOUR_FACEBOOK_APP_ID',
        'client_secret' => 'YOUR_FACEBOOK_APP_SECRET',
        'redirect_uri' => 'https://darujmi.sk/auth/callback.php?provider=facebook',
        'scopes' => ['email']
    ],
    'github' => [
        'client_id' => 'YOUR_GITHUB_CLIENT_ID',
        'client_secret' => 'YOUR_GITHUB_CLIENT_SECRET',
        'redirect_uri' => 'https://darujmi.sk/auth/callback.php?provider=github',
        'scopes' => ['user:email']
    ]
];
