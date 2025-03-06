<?php
require_once '../../private/includes/init.php';

// Redirect if already logged in
if (isLoggedIn()) {
    redirect('/');
}

$errors = [];

// Process login form
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';

    // Validate input
    if (empty($email)) {
        $errors['email'] = 'Email is required';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Invalid email format';
    }

    if (empty($password)) {
        $errors['password'] = 'Password is required';
    }

    // Attempt login if no validation errors
    if (empty($errors)) {
        if (loginUser($pdo, $email, $password)) {
            setFlashMessage('success', 'You have been logged in successfully');
            redirect('/');
        } else {
            $errors['login'] = 'Invalid email or password';
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login - Daruj Mi</title>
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
                <li><a href="/auth/register.php">Register</a></li>
            </ul>
        </nav>
    </header>

    <main class="container">
        <article class="grid">
            <div></div>
            <div>
                <h1>Login</h1>

                <?php if (isset($errors['login'])): ?>
                    <div class="alert alert-error">
                        <?= $errors['login'] ?>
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

                    <label for="password">
                        Password
                        <input type="password" id="password" name="password" placeholder="Your password" required>
                        <?php if (isset($errors['password'])): ?>
                            <small class="error"><?= $errors['password'] ?></small>
                        <?php endif; ?>
                    </label>

                    <button type="submit">Login</button>
                </form>

                <p>Don't have an account? <a href="/auth/register.php">Register</a></p>

                <!-- OAuth login buttons would go here -->
                <div class="oauth-buttons">
                    <p>Or login with:</p>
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
