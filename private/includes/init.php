<?php
session_start();

// Set error reporting in development
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Define base paths
define('BASE_PATH', dirname(dirname(__DIR__)));
define('PRIVATE_PATH', BASE_PATH . '/private');
define('PUBLIC_PATH', BASE_PATH . '/web');

// Include configuration and helper files
require_once PRIVATE_PATH . '/config/database.php';
require_once PRIVATE_PATH . '/includes/functions.php';
require_once PRIVATE_PATH . '/includes/auth.php';

// Include models
require_once PRIVATE_PATH . '/models/User.php';
require_once PRIVATE_PATH . '/models/WishList.php';
require_once PRIVATE_PATH . '/models/WishItem.php';

// Check for expired wishlists and update their status
updateExpiredWishlists($pdo);
