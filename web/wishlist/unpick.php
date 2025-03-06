<?php
require_once '../../private/includes/init.php';

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to unpick an item');
    redirect('/auth/login.php');
}

// Get item ID and return code
$itemId = isset($_POST['item_id']) ? (int)$_POST['item_id'] : 0;
$code = isset($_POST['code']) ? $_POST['code'] : '';

if (!$itemId || !$code) {
    setFlashMessage('error', 'Invalid request');
    redirect('/');
}

// Unpick the item
$wishItemModel = new WishItem($pdo);
if ($wishItemModel->unpickItem($itemId, getCurrentUserId())) {
    setFlashMessage('success', 'Item unpicked successfully');
} else {
    setFlashMessage('error', 'Failed to unpick item');
}

// Redirect back to the wishlist
redirect('/wishlist/view.php?code=' . $code);
