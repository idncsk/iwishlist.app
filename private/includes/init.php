<?php
// Define paths
define('PRIVATE_PATH', dirname(__DIR__));
define('WEB_PATH', dirname(PRIVATE_PATH) . '/web');

// Include Composer autoloader
require_once PRIVATE_PATH . '/vendor/autoload.php';

// Start session
session_start();

// Set error reporting in development
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Define base paths
define('BASE_PATH', dirname(dirname(__DIR__)));
define('PUBLIC_PATH', BASE_PATH . '/web');

// Include configuration files
$config = require_once PRIVATE_PATH . '/config/database.php';

// Connect to database
try {
    $pdo = new PDO(
        "mysql:host={$config['host']};dbname={$config['dbname']};charset=utf8mb4",
        $config['username'],
        $config['password'],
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
