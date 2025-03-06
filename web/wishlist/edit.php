<?php
require_once '../../private/includes/init.php';

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to edit a wishlist');
    redirect('/auth/login.php');
}

// Get wishlist ID
$wishlistId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if (!$wishlistId) {
    setFlashMessage('error', 'Invalid wishlist ID');
    redirect('/');
}

// Get wishlist data
$wishlistModel = new WishList($pdo);
$wishlist = $wishlistModel->getById($wishlistId);

// Check if wishlist exists and user is the owner
if (!$wishlist || $wishlist['user_id'] !== getCurrentUserId()) {
    setFlashMessage('error', 'You do not have permission to edit this wishlist');
    redirect('/');
}

// Get wishlist items
$wishItemModel = new WishItem($pdo);
$items = $wishItemModel->getAllForWishlist($wishlistId);

$errors = [];

// Process wishlist update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_wishlist'])) {
    $name = $_POST['name'] ?? '';
    $description = $_POST['description'] ?? '';
    $expirationDate = $_POST['expiration_date'] ?? '';
    $accessLevel = $_POST['access_level'] ?? 'public';
    $password = $_POST['password'] ?? '';
    $changePassword = isset($_POST['change_password']) && $_POST['change_password'] === '1';

    // Validate input
    if (empty($name)) {
        $errors['name'] = 'Name is required';
    }

    if (empty($expirationDate)) {
        $errors['expiration_date'] = 'Expiration date is required';
    }

    if ($changePassword && ($accessLevel === 'protected' || $accessLevel === 'private') && empty($password)) {
        $errors['password'] = 'Password is required for protected or private wishlists';
    }

    // Limit description length
    if (strlen($description) > 256) {
        $errors['description'] = 'Description must be less than 256 characters';
    }

    // Update wishlist if no errors
    if (empty($errors)) {
        $updateData = [
            'name' => $name,
            'description' => $description,
            'expiration_date' => $expirationDate,
            'access_level' => $accessLevel
        ];

        // Only update password if requested
        if ($changePassword && ($accessLevel === 'protected' || $accessLevel === 'private')) {
            $updateData['password'] = $password;
        }

        if ($wishlistModel->update($wishlistId, $updateData)) {
            setFlashMessage('success', 'Wishlist updated successfully');
            redirect('/wishlist/edit.php?id=' . $wishlistId);
        } else {
            $errors['update'] = 'Failed to update wishlist';
        }
    }
}

// Process add item
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['add_item'])) {
    $itemName = $_POST['item_name'] ?? '';
    $itemDescription = $_POST['item_description'] ?? '';

    // Validate input
    if (empty($itemName)) {
        $errors['item_name'] = 'Item name is required';
    }

    // Add item if no errors
    if (empty($errors)) {
        if ($wishItemModel->create($wishlistId, $itemName, $itemDescription)) {
            setFlashMessage('success', 'Item added successfully');
            redirect('/wishlist/edit.php?id=' . $wishlistId);
        } else {
            $errors['add_item'] = 'Failed to add item';
        }
    }
}

// Process delete item
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_item'])) {
    $itemId = (int)$_POST['item_id'];

    if ($wishItemModel->delete($itemId)) {
        setFlashMessage('success', 'Item deleted successfully');
        redirect('/wishlist/edit.php?id=' . $wishlistId);
    } else {
        $errors['delete_item'] = 'Failed to delete item';
    }
}

// Get flash message if any
$flash = getFlashMessage();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit Wishlist - Daruj Mi</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@1/css/pico.min.css">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <header class="container">
        <nav>
            <ul>
                <li><a href="/"><strong>Daruj Mi</strong></a></li>
            </ul>
            <ul>
                <li><a href="/">Home</a></li>
                <li><a href="/wishlist/view.php?code=<?= $wishlist['short_url'] ?>">View Wishlist</a></li>
                <li><a href="/auth/logout.php">Logout</a></li>
            </ul>
        </nav>
    </header>

    <main class="container">
        <?php if ($flash): ?>
            <div class="alert alert-<?= $flash['type'] ?>">
                <?= $flash['message'] ?>
            </div>
        <?php endif; ?>

        <h1>Edit Wishlist</h1>

        <div class="grid">
            <div>
                <!-- Wishlist details -->
                <article>
                    <header>
                        <h2>Wishlist Details</h2>
                    </header>

                    <?php if (isset($errors['update'])): ?>
                        <div class="alert alert-error">
                            <?= $errors['update'] ?>
                        </div>
                    <?php endif; ?>

                    <form method="POST" id="wishlist-form">
                        <input type="hidden" name="update_wishlist" value="1">

                        <label for="name">
                            Wishlist Name *
                            <input type="text" id="name" name="name" value="<?= htmlspecialchars($wishlist['name']) ?>" required>
                            <?php if (isset($errors['name'])): ?>
                                <small class="error"><?= $errors['name'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="description">
                            Description (optional, max 256 characters)
                            <textarea id="description" name="description" maxlength="256"><?= htmlspecialchars($wishlist['description'] ?? '') ?></textarea>
                            <?php if (isset($errors['description'])): ?>
                                <small class="error"><?= $errors['description'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="expiration_date">
                            Expiration Date *
                            <input type="datetime-local" id="expiration_date" name="expiration_date" value="<?= date('Y-m-d\TH:i', strtotime($wishlist['expiration_date'])) ?>" required>
                            <?php if (isset($errors['expiration_date'])): ?>
                                <small class="error"><?= $errors['expiration_date'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="access_level">
                            Access Level
                            <select id="access_level" name="access_level">
                                <option value="public" <?= $wishlist['access_level'] === 'public' ? 'selected' : '' ?>>Public (anyone can view, logged-in users can pick items)</option>
                                <option value="protected" <?= $wishlist['access_level'] === 'protected' ? 'selected' : '' ?>>Protected (anyone can view, only users with password can pick items)</option>
                                <option value="private" <?= $wishlist['access_level'] === 'private' ? 'selected' : '' ?>>Private (only users with password can view and pick items)</option>
                            </select>
                        </label>

                        <div id="password-container" style="display: none;">
                            <label for="change_password">
                                <input type="checkbox" id="change_password" name="change_password" value="1">
                                Change password
                            </label>

                            <label for="password">
                                Password
                                <input type="password" id="password" name="password" placeholder="New password for protected/private access">
                                <?php if (isset($errors['password'])): ?>
                                    <small class="error"><?= $errors['password'] ?></small>
                                <?php endif; ?>
                            </label>
                        </div>

                        <button type="submit">Update Wishlist</button>
                    </form>
                </article>

                <!-- Share information -->
                <article>
                    <header>
                        <h2>Share Your Wishlist</h2>
                    </header>

                    <p>Share this link with your friends and family:</p>
                    <input type="text" value="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url'] ?>" readonly>
                    <button id="copy-url" data-url="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url'] ?>">Copy Link</button>

                    <div class="share-buttons">
                        <a href="mailto:?subject=Check out my wishlist&body=Here's my wishlist: <?= 'https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url'] ?>" class="email">
                            Email
                        </a>
                        <a href="https://www.facebook.com/sharer/sharer.php?u=<?= urlencode('https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url']) ?>" target="_blank" class="facebook">
                            Facebook
                        </a>
                        <a href="https://twitter.com/intent/tweet?url=<?= urlencode('https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url']) ?>&text=Check out my wishlist" target="_blank" class="twitter">
                            Twitter/X
                        </a>
                    </div>
                </article>
            </div>

            <div>
                <!-- Wishlist items -->
                <article>
                    <header>
                        <h2>Wishlist Items</h2>
                    </header>

                    <?php if (isset($errors['add_item'])): ?>
                        <div class="alert alert-error">
                            <?= $errors['add_item'] ?>
                        </div>
                    <?php endif; ?>

                    <!-- Add new item form -->
                    <form method="POST">
                        <input type="hidden" name="add_item" value="1">

                        <label for="item_name">
                            Item Name *
                            <input type="text" id="item_name" name="item_name" placeholder="e.g., Book about electrical engineering" required>
                            <?php if (isset($errors['item_name'])): ?>
                                <small class="error"><?= $errors['item_name'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="item_description">
                            Item Description (optional)
                            <textarea id="item_description" name="item_description" placeholder="Add details about this item"></textarea>
                        </label>

                        <button type="submit">Add Item</button>
                    </form>

                    <?php if (isset($errors['delete_item'])): ?>
                        <div class="alert alert-error">
                            <?= $errors['delete_item'] ?>
                        </div>
                    <?php endif; ?>

                    <!-- List of items -->
                    <?php if (empty($items)): ?>
                        <p>You haven't added any items to this wishlist yet.</p>
                    <?php else: ?>
                        <div class="wishlist-items">
                            <?php foreach ($items as $item): ?>
                                <article class="<?= $item['picked_by'] ? 'picked' : '' ?>">
                                    <h3><?= htmlspecialchars($item['name']) ?></h3>

                                    <?php if ($item['description']): ?>
                                        <p><?= nl2br(htmlspecialchars($item['description'])) ?></p>
                                    <?php endif; ?>

                                    <?php if ($item['picked_by']): ?>
                                        <p><em>This item has been picked by someone</em></p>
                                    <?php else: ?>
                                        <form method="POST" onsubmit="return confirm('Are you sure you want to delete this item?');">
                                            <input type="hidden" name="delete_item" value="1">
                                            <input type="hidden" name="item_id" value="<?= $item['id'] ?>">
                                            <button type="submit" class="contrast outline">Delete Item</button>
                                        </form>
                                    <?php endif; ?>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </article>
            </div>
        </div>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>

    <script src="/assets/js/main.js"></script>
</body>
</html>
