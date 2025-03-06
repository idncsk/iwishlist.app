<?php
require_once '../../private/includes/init.php';

// Redirect if not logged in
if (!isLoggedIn()) {
    setFlashMessage('error', 'You must be logged in to view your profile');
    redirect('/auth/login.php');
}

// Get user data
$userModel = new User($pdo);
$userData = $userModel->getById(getCurrentUserId());

if (!$userData) {
    setFlashMessage('error', 'User not found');
    redirect('/');
}

$errors = [];

// Process profile update
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['update_profile'])) {
    $name = $_POST['name'] ?? '';
    $email = $_POST['email'] ?? '';

    // Validate input
    if (empty($email)) {
        $errors['email'] = 'Email is required';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Invalid email format';
    }

    // Update profile if no errors
    if (empty($errors)) {
        $updateData = [
            'name' => $name,
            'email' => $email
        ];

        if ($userModel->update(getCurrentUserId(), $updateData)) {
            setFlashMessage('success', 'Profile updated successfully');
            redirect('/auth/profile.php');
        } else {
            $errors['update'] = 'Failed to update profile';
        }
    }
}

// Process password change
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['change_password'])) {
    $currentPassword = $_POST['current_password'] ?? '';
    $newPassword = $_POST['new_password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';

    // Validate input
    if (empty($currentPassword)) {
        $errors['current_password'] = 'Current password is required';
    }

    if (empty($newPassword)) {
        $errors['new_password'] = 'New password is required';
    } elseif (strlen($newPassword) < 8) {
        $errors['new_password'] = 'New password must be at least 8 characters';
    }

    if ($newPassword !== $confirmPassword) {
        $errors['confirm_password'] = 'Passwords do not match';
    }

    // Verify current password
    if (empty($errors)) {
        $stmt = $pdo->prepare("SELECT password FROM users WHERE id = ?");
        $stmt->execute([getCurrentUserId()]);
        $user = $stmt->fetch();

        if (!password_verify($currentPassword, $user['password'])) {
            $errors['current_password'] = 'Current password is incorrect';
        } else {
            // Change password
            if ($userModel->changePassword(getCurrentUserId(), $newPassword)) {
                setFlashMessage('success', 'Password changed successfully');
                redirect('/auth/profile.php');
            } else {
                $errors['change_password'] = 'Failed to change password';
            }
        }
    }
}

// Get picked items
$wishItemModel = new WishItem($pdo);
$pickedItems = $wishItemModel->getPickedByUser(getCurrentUserId());

// Get flash message if any
$flash = getFlashMessage();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Profile - Daruj Mi</title>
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
                <li><a href="/wishlist/create.php">Create Wishlist</a></li>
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

        <h1>My Profile</h1>

        <div class="grid">
            <div>
                <!-- Profile details -->
                <article>
                    <header>
                        <h2>Profile Details</h2>
                    </header>

                    <?php if (isset($errors['update'])): ?>
                        <div class="alert alert-error">
                            <?= $errors['update'] ?>
                        </div>
                    <?php endif; ?>

                    <form method="POST">
                        <input type="hidden" name="update_profile" value="1">

                        <label for="email">
                            Email *
                            <input type="email" id="email" name="email" value="<?= htmlspecialchars($userData['email']) ?>" required>
                            <?php if (isset($errors['email'])): ?>
                                <small class="error"><?= $errors['email'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="name">
                            Name (optional)
                            <input type="text" id="name" name="name" value="<?= htmlspecialchars($userData['name'] ?? '') ?>">
                        </label>

                        <button type="submit">Update Profile</button>
                    </form>
                </article>

                <!-- Change password -->
                <article>
                    <header>
                        <h2>Change Password</h2>
                    </header>

                    <?php if (isset($errors['change_password'])): ?>
                        <div class="alert alert-error">
                            <?= $errors['change_password'] ?>
                        </div>
                    <?php endif; ?>

                    <form method="POST">
                        <input type="hidden" name="change_password" value="1">

                        <label for="current_password">
                            Current Password *
                            <input type="password" id="current_password" name="current_password" required>
                            <?php if (isset($errors['current_password'])): ?>
                                <small class="error"><?= $errors['current_password'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="new_password">
                            New Password *
                            <input type="password" id="new_password" name="new_password" required>
                            <?php if (isset($errors['new_password'])): ?>
                                <small class="error"><?= $errors['new_password'] ?></small>
                            <?php endif; ?>
                        </label>

                        <label for="confirm_password">
                            Confirm New Password *
                            <input type="password" id="confirm_password" name="confirm_password" required>
                            <?php if (isset($errors['confirm_password'])): ?>
                                <small class="error"><?= $errors['confirm_password'] ?></small>
                            <?php endif; ?>
                        </label>

                        <button type="submit">Change Password</button>
                    </form>
                </article>
            </div>

            <div>
                <!-- Picked items -->
                <article>
                    <header>
                        <h2>Your Picked Items</h2>
                    </header>

                    <?php if (empty($pickedItems)): ?>
                        <p>You haven't picked any items yet.</p>
                    <?php else: ?>
                        <div class="picked-items">
                            <?php foreach ($pickedItems as $item): ?>
                                <article>
                                    <h3><?= htmlspecialchars($item['name']) ?></h3>
                                    <p>From wishlist: <?= htmlspecialchars($item['wishlist_name']) ?></p>

                                    <?php if ($item['description']): ?>
                                        <p><?= nl2br(htmlspecialchars($item['description'])) ?></p>
                                    <?php endif; ?>

                                    <footer>
                                        <a href="/wishlist/view.php?code=<?= $item['short_url'] ?>" role="button" class="secondary outline">View Wishlist</a>
                                        <form method="POST" action="/wishlist/unpick.php">
                                            <input type="hidden" name="item_id" value="<?= $item['id'] ?>">
                                            <input type="hidden" name="code" value="<?= $item['short_url'] ?>">
                                            <button type="submit" class="contrast outline">Unpick Item</button>
                                        </form>
                                    </footer>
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
</body>
</html>
