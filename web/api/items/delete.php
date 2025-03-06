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
$itemId = isset($_POST['item_id']) ? (int)$_POST['item_id'] : 0;

if (!$itemId) {
    echo json_encode(['success' => false, 'message' => 'Invalid item ID']);
    exit;
}

// Get the item
$wishItemModel = new WishItem($pdo);
$item = $wishItemModel->getById($itemId);

if (!$item) {
    echo json_encode(['success' => false, 'message' => 'Item not found']);
    exit;
}

// Get the wishlist
$wishlistModel = new WishList($pdo);
$wishlist = $wishlistModel->getById($item['wishlist_id']);

// Check if user owns the wishlist
if (!$wishlist || $wishlist['user_id'] !== getCurrentUserId()) {
    echo json_encode(['success' => false, 'message' => 'You do not have permission to delete this item']);
    exit;
}

// Check if item is already picked
if ($item['picked_by']) {
    echo json_encode(['success' => false, 'message' => 'Cannot delete an item that has been picked']);
    exit;
}

// Delete the item
if ($wishItemModel->delete($itemId)) {
    echo json_encode(['success' => true]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to delete item']);
}
