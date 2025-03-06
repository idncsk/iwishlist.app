<?php
require_once '../../private/includes/init.php';

// Get wishlist by short URL
$code = $_GET['code'] ?? '';
if (empty($code)) {
    setFlashMessage('error', 'Invalid wishlist URL');
    redirect('/');
}

$wishlistModel = new WishList($pdo);
$wishlist = $wishlistModel->getByShortUrl($code);

if (!$wishlist) {
    setFlashMessage('error', 'Wishlist not found');
    redirect('/');
}

// Check if password is required for viewing
$passwordRequired = false;
$passwordProvided = false;
$passwordError = false;

if ($wishlist['access_level'] === 'private') {
    $passwordRequired = true;

    // Check if password was submitted
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['password'])) {
        if (password_verify($_POST['password'], $wishlist['password'])) {
            $passwordProvided = true;
            // Store password in session for this wishlist
            $_SESSION['wishlist_passwords'][$wishlist['id']] = $_POST['password'];
        } else {
            $passwordError = true;
        }
    } elseif (isset($_SESSION['wishlist_passwords'][$wishlist['id']])) {
        // Password was previously provided
        $passwordProvided = true;
    }
}

// If password is required but not provided, show password form
if ($passwordRequired && !$passwordProvided) {
    // Show password form
} else {
    // Get wishlist items
    $wishItemModel = new WishItem($pdo);
    $items = $wishItemModel->getAllForWishlist($wishlist['id']);

    // Check if current user can pick items
    $canPickItems = false;
    if (isLoggedIn()) {
        // For protected lists, check password
        if ($wishlist['access_level'] === 'protected') {
            if (isset($_SESSION['wishlist_passwords'][$wishlist['id']])) {
                $canPickItems = $wishlistModel->canPickItems(
                    $wishlist,
                    getCurrentUserId(),
                    $_SESSION['wishlist_passwords'][$wishlist['id']]
                );
            } elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['pick_password'])) {
                if (password_verify($_POST['pick_password'], $wishlist['password'])) {
                    $canPickItems = true;
                    // Store password in session for this wishlist
                    $_SESSION['wishlist_passwords'][$wishlist['id']] = $_POST['pick_password'];
                } else {
                    $pickPasswordError = true;
                }
            }
        } else {
            $canPickItems = $wishlistModel->canPickItems($wishlist, getCurrentUserId());
        }
    }

    // Handle item picking
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['pick_item']) && $canPickItems) {
        $itemId = (int)$_POST['pick_item'];
        if ($wishItemModel->pickItem($itemId, getCurrentUserId())) {
            setFlashMessage('success', 'Item picked successfully');
            redirect('/wishlist/view.php?code=' . $code);
        }
    }
}

// Get user data if this is the owner
$isOwner = isLoggedIn() && getCurrentUserId() === $wishlist['user_id'];
$userData = null;
if ($isOwner) {
    $userModel = new User($pdo);
    $userData = $userModel->getById($wishlist['user_id']);
}

// Get flash message if any
$flash = getFlashMessage();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($wishlist['name']) ?> - Daruj Mi</title>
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
                <?php if (isLoggedIn()): ?>
                    <li><a href="/wishlist/create.php">Create Wishlist</a></li>
                    <li><a href="/auth/logout.php">Logout</a></li>
                <?php else: ?>
                    <li><a href="/auth/login.php">Login</a></li>
                    <li><a href="/auth/register.php">Register</a></li>
                <?php endif; ?>
            </ul>
        </nav>
    </header>

    <main class="container">
        <?php if ($flash): ?>
            <div class="alert alert-<?= $flash['type'] ?>">
                <?= $flash['message'] ?>
            </div>
        <?php endif; ?>

        <?php if ($passwordRequired && !$passwordProvided): ?>
            <!-- Password protection form -->
            <div class="password-protection">
                <h2>This wishlist is password protected</h2>
                <p>Please enter the password to view this wishlist.</p>

                <?php if ($passwordError): ?>
                    <div class="alert alert-error">
                        Incorrect password. Please try again.
                    </div>
                <?php endif; ?>

                <form method="POST">
                    <label for="password">
                        Password
                        <input type="password" id="password" name="password" placeholder="Enter password" required>
                    </label>

                    <button type="submit">Submit</button>
                </form>
            </div>
        <?php else: ?>
            <article>
                <header>
                    <h1><?= htmlspecialchars($wishlist['name']) ?></h1>
                    <span class="badge <?= $wishlist['status'] === 'active' ? 'success' : 'secondary' ?>">
                        <?= ucfirst($wishlist['status']) ?>
                    </span>
                </header>

                <?php if ($wishlist['description']): ?>
                    <p><?= htmlspecialchars($wishlist['description']) ?></p>
                <?php endif; ?>

                <p>
                    <strong>Expires:</strong> <?= date('d.m.Y H:i', strtotime($wishlist['expiration_date'])) ?><br>
                    <strong>Access Level:</strong> <?= ucfirst($wishlist['access_level']) ?>
                </p>

                <?php if ($isOwner): ?>
                    <div class="grid">
                        <a href="/wishlist/edit.php?id=<?= $wishlist['id'] ?>" role="button" class="secondary">Edit Wishlist</a>
                        <a href="/wishlist/delete.php?id=<?= $wishlist['id'] ?>" role="button" class="contrast" onclick="return confirm('Are you sure you want to delete this wishlist?')">Delete Wishlist</a>
                    </div>
                <?php endif; ?>

                <!-- Share buttons -->
                <div>
                    <h3>Share this wishlist</h3>
                    <p>
                        <input type="text" value="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url'] ?>" readonly>
                        <button id="copy-url" data-url="<?= 'https://' . $_SERVER['HTTP_HOST'] . '/' . $wishlist['short_url'] ?>">Copy Link</button>
                    </p>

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
                </div>

                <!-- Wishlist items -->
                <section>
                    <h2>Wishlist Items</h2>

                    <?php if (empty($items)): ?>
                        <?php if ($isOwner): ?>
                            <p>You haven't added any items to this wishlist yet. <a href="/wishlist/edit.php?id=<?= $wishlist['id'] ?>">Add items now</a>.</p>
                        <?php else: ?>
                            <p>This wishlist doesn't have any items yet.</p>
                        <?php endif; ?>
                    <?php else: ?>
                        <?php if ($wishlist['access_level'] === 'protected' && !$isOwner && isLoggedIn() && !isset($_SESSION['wishlist_passwords'][$wishlist['id']])): ?>
                            <!-- Password form for picking from protected lists -->
                            <div class="password-protection">
                                <h3>Enter password to pick items</h3>
                                <p>This wishlist requires a password to pick items.</p>

                                <?php if (isset($pickPasswordError)): ?>
                                    <div class="alert alert-error">
                                        Incorrect password. Please try again.
                                    </div>
                                <?php endif; ?>

                                <form method="POST">
                                    <label for="pick_password">
                                        Password
                                        <input type="password" id="pick_password" name="pick_password" placeholder="Enter password" required>
                                    </label>

                                    <button type="submit">Submit</button>
                                </form>
                            </div>
                        <?php endif; ?>

                        <div class="wishlist-items">
                            <?php foreach ($items as $item): ?>
                                <article class="<?= $item['picked_by'] ? 'picked' : '' ?>">
                                    <h3><?= htmlspecialchars($item['name']) ?></h3>

                                    <?php if ($item['description']): ?>
                                        <p><?= nl2br(htmlspecialchars($item['description'])) ?></p>
                                    <?php endif; ?>

                                    <?php if (!$isOwner): ?>
                                        <?php if ($item['picked_by']): ?>
                                            <p><em>This item has already been picked</em></p>

                                            <?php if (isLoggedIn() && $item['picked_by'] === getCurrentUserId()): ?>
                                                <form method="POST" action="/wishlist/unpick.php">
                                                    <input type="hidden" name="item_id" value="<?= $item['id'] ?>">
                                                    <input type="hidden" name="code" value="<?= $code ?>">
                                                    <button type="submit" class="secondary outline">Unpick Item</button>
                                                </form>
                                            <?php endif; ?>
                                        <?php elseif ($canPickItems): ?>
                                            <form method="POST">
                                                <input type="hidden" name="pick_item" value="<?= $item['id'] ?>">
                                                <button type="submit">Pick This Item</button>
                                            </form>
                                        <?php elseif (!isLoggedIn()): ?>
                                            <p><a href="/auth/login.php">Login</a> to pick this item</p>
                                        <?php endif; ?>
                                    <?php endif; ?>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    <?php endif; ?>
                </section>
            </article>
        <?php endif; ?>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>

    <script src="/assets/js/main.js"></script>
</body>
</html>
