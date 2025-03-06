<?php
require_once '../../private/includes/init.php';

// Logout user
logoutUser();

// Redirect to home page
setFlashMessage('info', 'You have been logged out successfully');
redirect('/');
