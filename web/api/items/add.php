<?php
require_once '../../../private/includes/init.php';

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('HTTP/1.1 405 Method Not Allowed');
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

// Check if user is logged in
if (!isLoggedIn()) {
    echo json_encode(['success' => false, 'message' => 'You must be logged in']);
    exit;
}

// Get and validate input
$wishlistId = isset($_POST['wishlist_id']) ? (int)$_POST['wishlist_id'] : 0;
$name = $_POST['item_name'] ?? '';
$description = $_POST['item_description'] ?? '';

if (!$wishlistId) {
    echo json_encode(['success' => false, 'message' => 'Invalid wishlist ID']);
    exit;
}

if (empty($name)) {
    echo json_encode(['success' => false, 'message' => 'Item name is required']);
    exit;
}

// Check if user owns the wishlist
$wishlistModel = new WishList($pdo);
$wishlist = $wishlistModel->getById($wishlistId);

if (!$wishlist || $wishlist['user_id'] !== getCurrentUserId()) {
    echo json_encode(['success' => false, 'message' => 'You do not have permission to edit this wishlist']);
    exit;
}

// Add the item
$wishItemModel = new WishItem($pdo);
$itemData = [
    'wishlist_id' => $wishlistId,
    'name' => $name,
    'description' => $description
];

$itemId = $wishItemModel->create($itemData);

if ($itemId) {
    // Get the newly created item
    $item = $wishItemModel->getById($itemId);
    echo json_encode(['success' => true, 'item' => $item]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to add item']);
}
