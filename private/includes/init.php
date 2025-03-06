<?php
// Define paths
define('PRIVATE_PATH', dirname(__DIR__));
define('WEB_PATH', dirname(PRIVATE_PATH) . '/web');

// Include Composer autoloader
require_once PRIVATE_PATH . '/vendor/autoload.php';

// Load environment variables
$dotenv = new DarujMi\Config\DotEnv(PRIVATE_PATH . '/.env');
$dotenv->load();

// Start session
session_start();

// Set error reporting based on environment
if (getenv('APP_ENV') === 'development') {
    ini_set('display_errors', 1);
    ini_set('display_startup_errors', 1);
    error_reporting(E_ALL);
} else {
    ini_set('display_errors', 0);
    error_reporting(E_ALL & ~E_NOTICE & ~E_DEPRECATED & ~E_STRICT);
}

// Define base paths
define('BASE_PATH', dirname(dirname(__DIR__)));
define('PUBLIC_PATH', BASE_PATH . '/web');

// Connect to database
try {
    // Get database configuration from environment variables
    $dbHost = getenv('DB_HOST');
    $dbName = getenv('DB_NAME');
    $dbUser = getenv('DB_USER');
    $dbPass = getenv('DB_PASS');

    // Check if all required config keys exist
    if (!$dbHost || !$dbName || !$dbUser || !$dbPass) {
        die("Database configuration error: Missing required environment variables");
    }

    $pdo = new PDO(
        "mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4",
        $dbUser,
        $dbPass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );
} catch (PDOException $e) {
    die("Database connection failed: " . $e->getMessage());
}

// Include helper files
require_once PRIVATE_PATH . '/includes/functions.php';
require_once PRIVATE_PATH . '/includes/auth.php';

// Include model classes
require_once PRIVATE_PATH . '/models/User.php';
require_once PRIVATE_PATH . '/models/WishList.php';
require_once PRIVATE_PATH . '/models/WishItem.php';

// Check for expired wishlists and update their status
updateExpiredWishlists($pdo);
