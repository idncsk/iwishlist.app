<?php
require_once '../../private/includes/init.php';

// Redirect if already logged in
if (isLoggedIn()) {
    redirect('/');
}

$errors = [];

// Process registration form
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';
    $name = $_POST['name'] ?? '';

    // Validate input
    if (empty($email)) {
        $errors['email'] = 'Email is required';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Invalid email format';
    }

    if (empty($password)) {
        $errors['password'] = 'Password is required';
    } elseif (strlen($password) < 8) {
        $errors['password'] = 'Password must be at least 8 characters';
    }

    if ($password !== $confirmPassword) {
        $errors['confirm_password'] = 'Passwords do not match';
    }

    // Attempt registration if no validation errors
    if (empty($errors)) {
        $userId = registerUser($pdo, $email, $password, $name);

        if ($userId) {
            // Auto-login after registration
            $_SESSION['user_id'] = $userId;

            setFlashMessage('success', 'Your account has been created successfully');
            redirect('/');
        } else {
            $errors['register'] = 'Registration failed. Email may already be in use.';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - Daruj Mi</title>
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
                <li><a href="/auth/login.php">Login</a></li>
            </ul>
        </nav>
    </header>

    <main class="container">
        <article class="grid">
            <div></div>
            <div>
                <h1>Register</h1>

                <?php if (isset($errors['register'])): ?>
                    <div class="alert alert-error">
                        <?= $errors['register'] ?>
                    </div>
                <?php endif; ?>

                <form method="POST">
                    <label for="email">
                        Email
                        <input type="email" id="email" name="email" placeholder="your@email.com" value="<?= htmlspecialchars($_POST['email'] ?? '') ?>" required>
                        <?php if (isset($errors['email'])): ?>
                            <small class="error"><?= $errors['email'] ?></small>
                        <?php endif; ?>
                    </label>

                    <label for="name">
                        Name (optional)
                        <input type="text" id="name" name="name" placeholder="Your name" value="<?= htmlspecialchars($_POST['name'] ?? '') ?>">
                    </label>

                    <label for="password">
                        Password
                        <input type="password" id="password" name="password" placeholder="Create a password" required>
                        <?php if (isset($errors['password'])): ?>
                            <small class="error"><?= $errors['password'] ?></small>
                        <?php endif; ?>
                    </label>

                    <label for="confirm_password">
                        Confirm Password
                        <input type="password" id="confirm_password" name="confirm_password" placeholder="Confirm your password" required>
                        <?php if (isset($errors['confirm_password'])): ?>
                            <small class="error"><?= $errors['confirm_password'] ?></small>
                        <?php endif; ?>
                    </label>

                    <button type="submit">Register</button>
                </form>

                <p>Already have an account? <a href="/auth/login.php">Login</a></p>

                <!-- OAuth registration buttons would go here -->
                <div class="oauth-buttons">
                    <p>Or register with:</p>
                    <div class="grid">
                        <a href="/auth/oauth.php?provider=google" role="button" class="secondary">Google</a>
                        <a href="/auth/oauth.php?provider=facebook" role="button" class="secondary">Facebook</a>
                        <a href="/auth/oauth.php?provider=github" role="button" class="secondary">GitHub</a>
                    </div>
                </div>
            </div>
            <div></div>
        </article>
    </main>

    <footer class="container">
        <small>&copy; <?= date('Y') ?> Daruj Mi - Gift Management</small>
    </footer>
</body>
</html>
