<?php
require_once '../../private/includes/init.php';

// Get wishlist ID from URL
$wishlistId = isset($_GET['id']) ? (int)$_GET['id'] : 0;

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to edit a wishlist');
    redirect('/auth/login.php');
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
$items = $wishItemModel->getByWishlistId($wishlistId);

// Set page title
$pageTitle = 'Edit Wishlist - ' . htmlspecialchars($wishlist['name']);

// Include header
include_once '../../web/includes/header.php';
?>

<div class="page-header">
    <h1>Edit Wishlist</h1>
    <button id="theme-toggle" class="button button-outline">Toggle Theme</button>
</div>

<div class="wishlist-container">
    <div class="card wishlist-card">
        <div class="wishlist-header">
            <h2><?= htmlspecialchars($wishlist['name']) ?></h2>
            <div class="wishlist-meta">
                <span class="badge badge-<?= $wishlist['access_level'] ?>"><?= ucfirst($wishlist['access_level']) ?></span>
                <span class="expiration">Expires: <?= date('d.m.Y H:i', strtotime($wishlist['expiration_date'])) ?></span>
            </div>
            <?php if ($wishlist['description']): ?>
                <p class="wishlist-description"><?= nl2br(htmlspecialchars($wishlist['description'])) ?></p>
            <?php endif; ?>
        </div>

        <div class="wishlist-share">
            <h3>Share Your Wishlist</h3>
            <div class="share-input-group">
                <input type="text" class="input share-url" value="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/w/' . $wishlist['short_url'] ?>" readonly>
                <button id="copy-url" class="button button-primary" data-url="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/w/' . $wishlist['short_url'] ?>">Copy</button>
            </div>
            <div class="share-buttons">
                <a href="mailto:?subject=Check out my wishlist&body=Here's my wishlist: <?= 'https://' . $_SERVER['HTTP_HOST'] . '/w/' . $wishlist['short_url'] ?>" class="button button-outline">
                    Email
                </a>
                <a href="https://www.facebook.com/sharer/sharer.php?u=<?= urlencode('https://' . $_SERVER['HTTP_HOST'] . '/w/' . $wishlist['short_url']) ?>" target="_blank" class="button button-outline">
                    Facebook
                </a>
                <a href="https://twitter.com/intent/tweet?url=<?= urlencode('https://' . $_SERVER['HTTP_HOST'] . '/w/' . $wishlist['short_url']) ?>&text=Check out my wishlist" target="_blank" class="button button-outline">
                    Twitter/X
                </a>
            </div>
        </div>

        <div class="wishlist-items-section">
            <div class="items-header">
                <h3>Wishlist Items</h3>
                <button id="add-item-toggle" class="button button-circle">+</button>
            </div>

            <div id="add-item-form-container" class="add-item-form-container" style="display: none;">
                <form id="add-item-form" method="POST" class="item-form card">
                    <input type="hidden" name="wishlist_id" value="<?= $wishlist['id'] ?>">

                    <div class="form-group">
                        <label for="item_name" class="label">Item Name *</label>
                        <input type="text" id="item_name" name="item_name" class="input" placeholder="e.g., Book about electrical engineering" required>
                    </div>

                    <div class="form-group">
                        <label for="item_description" class="label">Item Description (optional)</label>
                        <textarea id="item_description" name="item_description" class="input" placeholder="Add details about this item"></textarea>
                    </div>

                    <div class="form-actions">
                        <button type="button" id="cancel-add-item" class="button button-outline">Cancel</button>
                        <button type="submit" class="button button-primary">Add Item</button>
                    </div>
                </form>
            </div>

            <div id="items-list" class="wishlist-items">
                <?php if (empty($items)): ?>
                    <p id="no-items-message" class="text-muted">You haven't added any items to this wishlist yet.</p>
                <?php else: ?>
                    <?php foreach ($items as $item): ?>
                        <article class="wishlist-item <?= $item['picked_by'] ? 'picked' : '' ?>" data-item-id="<?= $item['id'] ?>">
                            <h3 class="item-title"><?= htmlspecialchars($item['name']) ?></h3>

                            <?php if ($item['description']): ?>
                                <p class="item-description"><?= nl2br(htmlspecialchars($item['description'])) ?></p>
                            <?php endif; ?>

                            <?php if ($item['picked_by']): ?>
                                <p class="item-picked"><em>This item has been picked by someone</em></p>
                            <?php else: ?>
                                <button class="button button-destructive delete-item-btn" data-item-id="<?= $item['id'] ?>">Delete</button>
                            <?php endif; ?>
                        </article>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
        </div>

        <div class="wishlist-actions">
            <a href="/wishlists/<?= $wishlist['id'] ?>" class="button button-secondary">View Wishlist</a>
            <a href="/" class="button button-outline">Back to Home</a>
        </div>
    </div>
</div>

<?php include_once '../../web/includes/footer.php'; ?>
