<?php
require_once '../private/includes/init.php';

// Get user data if logged in
$userData = null;
if (isLoggedIn()) {
    $user = new User($pdo);
    $userData = $user->getById(getCurrentUserId());

    // Get user's wishlists
    $wishlist = new WishList($pdo);
    $userWishlists = $wishlist->getAllForUser(getCurrentUserId());
}

// Get flash message if any
$flash = getFlashMessage();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daruj Mi - Gift Management</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@1/css/pico.min.css">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <header class="container">
        <nav>
            <ul>
                <li><strong>Daruj Mi</strong></li>
            </ul>
            <ul>
                <?php if (isLoggedIn()): ?>
                    <li><a href="/wishlist/create.php">Create Wishlist</a></li>
                    <li><a href="/auth/profile.php">My Profile</a></li>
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

        <section>
            <h1>Welcome to Daruj Mi</h1>
            <p>The simple way to manage your gift wishlists and share them with friends and family.</p>

            <?php if (!isLoggedIn()): ?>
                <div class="grid">
                    <div>
                        <a href="/auth/register.php" role="button">Register</a>
                    </div>
                    <div>
                        <a href="/auth/login.php" role="button" class="secondary">Login</a>
                    </div>
                </div>
            <?php else: ?>
                <h2>Your Wishlists</h2>
                <?php if (empty($userWishlists)): ?>
                    <p>You don't have any wishlists yet. <a href="/wishlist/create.php">Create your first wishlist</a>.</p>
                <?php else: ?>
                    <div class="wishlists">
                        <?php foreach ($userWishlists as $list): ?>
                            <article>
                                <header>
                                    <h3><?= htmlspecialchars($list['name']) ?></h3>
                                    <span class="badge <?= $list['status'] === 'active' ? 'success' : 'secondary' ?>">
                                        <?= ucfirst($list['status']) ?>
                                    </span>
                                </header>
                                <?php if ($list['description']): ?>
                                    <p><?= htmlspecialchars($list['description']) ?></p>
                                <?php endif; ?>
                                <p>
                                    <strong>Access:</strong> <?= ucfirst($list['access_level']) ?><br>
                                    <strong>Expires:</strong> <?= date('d.m.Y H:i', strtotime($list['expiration_date'])) ?>
                                </p>
                                <footer>
                                    <a href="/wishlist/view.php?code=<?= $list['short_url'] ?>" role="button" class="secondary">View</a>
                                    <a href="/wishlist/edit.php?id=<?= $list['id'] ?>" role="button" class="secondary outline">Edit</a>
                                    <a href="/wishlist/delete.php?id=<?= $list['id'] ?>" role="button" class="contrast outline" onclick="return confirm('Are you sure you want to delete this wishlist?')">Delete</a>
                                </footer>
                            </article>
                        <?php endforeach; ?>
                    </div>
                    <p>
                        <a href="/wishlist/create.php" role="button">Create New Wishlist</a>
                    </p>
                <?php endif; ?>

                <h2>Your Picked Items</h2>
                <?php
                $wishItem = new WishItem($pdo);
                $pickedItems = $wishItem->getPickedByUser(getCurrentUserId());

                if (empty($pickedItems)):
                ?>
                    <p>You haven't picked any items yet.</p>
                <?php else: ?>
                    <div class="picked-items">
                        <?php foreach ($pickedItems as $item): ?>
                            <article>
                                <h4><?= htmlspecialchars($item['name']) ?></h4>
                                <p>From wishlist: <?= htmlspecialchars($item['wishlist_name']) ?></p>
                                <footer>
                                    <a href="/wishlist/view.php?code=<?= $item['short_url'] ?>" role="button" class="secondary outline">View Wishlist</a>
                                    <a href="/wishlist/unpick.php?id=<?= $item['id'] ?>" role="button" class="contrast outline">Unpick</a>
                                </footer>
                            </article>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            <?php endif; ?>
        </section>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>

    <script src="/assets/js/main.js"></script>
</body>
</html>
