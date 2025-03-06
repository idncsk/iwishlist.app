<?php
require_once '../../private/includes/init.php';

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to create a wishlist');
    redirect('/auth/login.php');
}

$errors = [];

// Process form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = $_POST['name'] ?? '';
    $description = $_POST['description'] ?? '';
    $expirationDate = $_POST['expiration_date'] ?? '';
    $accessLevel = $_POST['access_level'] ?? 'public';
    $password = $_POST['password'] ?? '';

    // Validate input
    if (empty($name)) {
        $errors['name'] = 'Name is required';
    }

    if (empty($expirationDate)) {
        $errors['expiration_date'] = 'Expiration date is required';
    } elseif (strtotime($expirationDate) <= time()) {
        $errors['expiration_date'] = 'Expiration date must be in the future';
    }

    if (($accessLevel === 'protected' || $accessLevel === 'private') && empty($password)) {
        $errors['password'] = 'Password is required for protected or private wishlists';
    }

    // Limit description length
    if (strlen($description) > 256) {
        $errors['description'] = 'Description must be less than 256 characters';
    }

    // Create wishlist if no errors
    if (empty($errors)) {
        $wishlist = new WishList($pdo);
        $wishlistId = $wishlist->create(
            getCurrentUserId(),
            $name,
            $expirationDate,
            $description,
            $accessLevel,
            $password
        );

        if ($wishlistId) {
            setFlashMessage('success', 'Wishlist created successfully');
            redirect('/wishlist/edit.php?id=' . $wishlistId);
        } else {
            $errors['create'] = 'Failed to create wishlist';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create Wishlist - Daruj Mi</title>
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
                <li><a href="/auth/logout.php">Logout</a></li>
            </ul>
        </nav>
    </header>

    <main class="container">
        <h1>Create New Wishlist</h1>

        <?php if (isset($errors['create'])): ?>
            <div class="alert alert-error">
                <?= $errors['create'] ?>
            </div>
        <?php endif; ?>

        <form method="POST" id="wishlist-form">
            <div class="grid">
                <label for="name">
                    Wishlist Name *
                    <input type="text" id="name" name="name" placeholder="e.g., Birthday Wishlist" value="<?= htmlspecialchars($_POST['name'] ?? '') ?>" required>
                    <?php if (isset($errors['name'])): ?>
                        <small class="error"><?= $errors['name'] ?></small>
                    <?php endif; ?>
                </label>

                <label for="expiration_date">
                    Expiration Date *
                    <input type="datetime-local" id="expiration_date" name="expiration_date" value="<?= htmlspecialchars($_POST['expiration_date'] ?? '') ?>" required>
                    <?php if (isset($errors['expiration_date'])): ?>
                        <small class="error"><?= $errors['expiration_date'] ?></small>
                    <?php endif; ?>
                </label>
            </div>

            <label for="description">
                Description (optional, max 256 characters)
                <textarea id="description" name="description" placeholder="Brief description of your wishlist" maxlength="256"><?= htmlspecialchars($_POST['description'] ?? '') ?></textarea>
                <?php if (isset($errors['description'])): ?>
                    <small class="error"><?= $errors['description'] ?></small>
                <?php endif; ?>
            </label>

            <label for="access_level">
                Access Level
                <select id="access_level" name="access_level">
                    <option value="public" <?= (($_POST['access_level'] ?? '') === 'public') ? 'selected' : '' ?>>Public (anyone can view, logged-in users can pick items)</option>
                    <option value="protected" <?= (($_POST['access_level'] ?? '') === 'protected') ? 'selected' : '' ?>>Protected (anyone can view, only users with password can pick items)</option>
                    <option value="private" <?= (($_POST['access_level'] ?? '') === 'private') ? 'selected' : '' ?>>Private (only users with password can view and pick items)</option>
                </select>
            </label>

            <div id="password-container" style="display: none;">
                <label for="password">
                    Password
                    <input type="password" id="password" name="password" placeholder="Password for protected/private access">
                    <?php if (isset($errors['password'])): ?>
                        <small class="error"><?= $errors['password'] ?></small>
                    <?php endif; ?>
                </label>
            </div>

            <div class="grid">
                <button type="submit">Create Wishlist</button>
                <a href="/" role="button" class="secondary">Cancel</a>
            </div>
        </form>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>

    <script src="/assets/js/main.js"></script>
</body>
</html>
