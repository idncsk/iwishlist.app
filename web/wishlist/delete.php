<?php
require_once '../../private/includes/init.php';

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to delete a wishlist');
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
    setFlashMessage('error', 'You do not have permission to delete this wishlist');
    redirect('/');
}

// Process deletion
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['confirm_delete'])) {
    if ($wishlistModel->delete($wishlistId)) {
        setFlashMessage('success', 'Wishlist deleted successfully');
        redirect('/');
    } else {
        setFlashMessage('error', 'Failed to delete wishlist');
        redirect('/wishlist/edit.php?id=' . $wishlistId);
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
    <title>Delete Wishlist - Daruj Mi</title>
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
                <li><a href="/wishlist/edit.php?id=<?= $wishlist['id'] ?>">Edit Wishlist</a></li>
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

        <article class="grid">
            <div></div>
            <div>
                <h1>Delete Wishlist</h1>

                <p>Are you sure you want to delete the wishlist "<?= htmlspecialchars($wishlist['name']) ?>"?</p>
                <p>This action cannot be undone. All items in this wishlist will also be deleted.</p>

                <form method="POST">
                    <input type="hidden" name="confirm_delete" value="1">

                    <div class="grid">
                        <button type="submit" class="contrast">Delete Wishlist</button>
                        <a href="/wishlist/edit.php?id=<?= $wishlist['id'] ?>" role="button" class="secondary">Cancel</a>
                    </div>
                </form>
            </div>
            <div></div>
        </article>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>
</body>
</html>
