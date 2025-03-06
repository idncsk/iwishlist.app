<?php
require_once PRIVATE_PATH . '/src/Auth/LocalAuthProvider.php';
require_once PRIVATE_PATH . '/src/Auth/OAuthProvider.php';

use DarujMi\Auth\LocalAuthProvider;
use DarujMi\Auth\OAuthProvider;

/**
 * Register a new user
 *
 * @param PDO $pdo Database connection
 * @param string $email User email
 * @param string $password User password
 * @param string $name User name (optional)
 * @return int|false User ID on success, false on failure
 */
function registerUser($pdo, $email, $password, $name = null) {
    $localAuth = new LocalAuthProvider($pdo);
    return $localAuth->register($email, $password, $name);
}

/**
 * Register or login a user via OAuth
 *
 * @param PDO $pdo Database connection
 * @param string $email User email
 * @param string $provider OAuth provider (google, facebook, github)
 * @param string $oauthId OAuth ID
 * @param string $name User name (optional)
 * @return int|false User ID on success, false on failure
 */
function oauthLogin($pdo, $email, $provider, $oauthId, $name = null) {
    $oauthProvider = new OAuthProvider($pdo);
    return $oauthProvider->login($email, $provider, $oauthId, $name);
}

/**
 * Login a user with email and password
 *
 * @param PDO $pdo Database connection
 * @param string $email User email
 * @param string $password User password
 * @return bool True on success, false on failure
 */
function loginUser($pdo, $email, $password) {
    $localAuth = new LocalAuthProvider($pdo);
    $userId = $localAuth->login($email, $password);

    if ($userId) {
        $_SESSION['user_id'] = $userId;
        return true;
    }

    return false;
}

/**
 * Check if user is logged in
 *
 * @return bool True if logged in, false otherwise
 */
function isLoggedIn() {
    return isset($_SESSION['user_id']);
}

/**
 * Get current user ID
 *
 * @return int|null User ID if logged in, null otherwise
 */
function getCurrentUserId() {
    return isLoggedIn() ? $_SESSION['user_id'] : null;
}

/**
 * Logout current user
 */
function logoutUser() {
    unset($_SESSION['user_id']);
    session_destroy();
}
