<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle ?? 'Daruj Mi - Gift Management' ?></title>
    <link rel="stylesheet" href="/assets/css/normalize.css">
    <link rel="stylesheet" href="/assets/css/shadcn.css">
    <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body>
    <header class="container">
        <div class="header-content">
            <div class="logo">
                <a href="/">Daruj Mi</a>
            </div>
            <nav class="main-nav">
                <ul>
                    <li><a href="/">Home</a></li>
                    <?php if (isLoggedIn()): ?>
                        <li><a href="/wishlist/create">Create Wishlist</a></li>
                        <li><a href="/auth/logout.php">Logout</a></li>
                    <?php else: ?>
                        <li><a href="/auth/login.php">Login</a></li>
                        <li><a href="/auth/register.php">Register</a></li>
                    <?php endif; ?>
                </ul>
            </nav>
        </div>
    </header>

    <main class="container">
        <?php if (hasFlashMessage()): ?>
            <div class="notification <?= getFlashMessageType() ?>">
                <?= getFlashMessage() ?>
            </div>
        <?php endif; ?>
