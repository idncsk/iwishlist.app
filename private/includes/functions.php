<?php
/**
 * Generate a random short URL for wishlists
 *
 * @param PDO $pdo Database connection
 * @param int $length Length of the short URL
 * @return string Unique short URL
 */
function generateShortUrl($pdo, $length = 6) {
    $characters = '0123456789abcdefghijklmnopqrstuvwxyz';
    $charactersLength = strlen($characters);

    do {
        $shortUrl = '';
        for ($i = 0; $i < $length; $i++) {
            $shortUrl .= $characters[rand(0, $charactersLength - 1)];
        }

        // Check if this short URL already exists
        $stmt = $pdo->prepare("SELECT id FROM wishlists WHERE short_url = ?");
        $stmt->execute([$shortUrl]);
    } while ($stmt->rowCount() > 0);

    return $shortUrl;
}

/**
 * Update expired wishlists
 *
 * @param PDO $pdo Database connection
 */
function updateExpiredWishlists($pdo) {
    $stmt = $pdo->prepare("
        UPDATE wishlists
        SET status = 'expired'
        WHERE expiration_date < NOW()
        AND status = 'active'
    ");
    $stmt->execute();
}

/**
 * Redirect to a specific URL
 *
 * @param string $url URL to redirect to
 */
function redirect($url) {
    header("Location: $url");
    exit;
}

/**
 * Display a flash message
 *
 * @param string $type Message type (success, error, info)
 * @param string $message Message content
 */
function setFlashMessage($type, $message) {
    $_SESSION['flash'] = [
        'type' => $type,
        'message' => $message
    ];
}

/**
 * Get and clear flash message
 *
 * @return array|null Flash message or null if none exists
 */
function getFlashMessage() {
    if (isset($_SESSION['flash'])) {
        $flash = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $flash;
    }
    return null;
}

/**
 * Sanitize user input
 *
 * @param string $input User input
 * @return string Sanitized input
 */
function sanitize($input) {
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}
