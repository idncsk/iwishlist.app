// Main JavaScript file for Daruj Mi

document.addEventListener('DOMContentLoaded', function() {
    // Handle flash messages auto-hide
    const flashMessages = document.querySelectorAll('.alert');
    flashMessages.forEach(message => {
        setTimeout(() => {
            message.style.opacity = '0';
            setTimeout(() => {
                message.style.display = 'none';
            }, 500);
        }, 5000);
    });

    // Copy wishlist URL to clipboard
    const copyUrlButton = document.getElementById('copy-url');
    if (copyUrlButton) {
        copyUrlButton.addEventListener('click', function(e) {
            e.preventDefault();
            const url = this.getAttribute('data-url');

            navigator.clipboard.writeText(url).then(() => {
                // Show success message
                const originalText = this.textContent;
                this.textContent = 'Copied!';
                setTimeout(() => {
                    this.textContent = originalText;
                }, 2000);
            }).catch(err => {
                console.error('Could not copy text: ', err);
            });
        });
    }

    // Form validation for wishlist creation/editing
    const wishlistForm = document.getElementById('wishlist-form');
    if (wishlistForm) {
        wishlistForm.addEventListener('submit', function(e) {
            const nameField = document.getElementById('name');
            const expirationField = document.getElementById('expiration_date');
            const accessLevel = document.getElementById('access_level');
            const passwordField = document.getElementById('password');

            let isValid = true;

            // Reset error messages
            document.querySelectorAll('.error-message').forEach(el => el.remove());

            // Validate name
            if (!nameField.value.trim()) {
                addErrorMessage(nameField, 'Name is required');
                isValid = false;
            }

            // Validate expiration date
            if (!expirationField.value) {
                addErrorMessage(expirationField, 'Expiration date is required');
                isValid = false;
            }

            // Validate password for protected/private lists
            if ((accessLevel.value === 'protected' || accessLevel.value === 'private') &&
                !passwordField.value.trim()) {
                addErrorMessage(passwordField, 'Password is required for protected/private lists');
                isValid = false;
            }

            if (!isValid) {
                e.preventDefault();
            }
        });

        // Show/hide password field based on access level
        const accessLevelField = document.getElementById('access_level');
        const passwordContainer = document.getElementById('password-container');

        if (accessLevelField && passwordContainer) {
            accessLevelField.addEventListener('change', function() {
                if (this.value === 'protected' || this.value === 'private') {
                    passwordContainer.style.display = 'block';
                } else {
                    passwordContainer.style.display = 'none';
                }
            });

            // Initial state
            if (accessLevelField.value === 'protected' || accessLevelField.value === 'private') {
                passwordContainer.style.display = 'block';
            } else {
                passwordContainer.style.display = 'none';
            }
        }
    }

    // Helper function to add error message
    function addErrorMessage(element, message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.style.color = 'red';
        errorDiv.style.fontSize = '0.8rem';
        errorDiv.style.marginTop = '0.25rem';
        errorDiv.textContent = message;

        element.parentNode.insertBefore(errorDiv, element.nextSibling);
    }

    // Item management with AJAX
    const itemForm = document.getElementById('add-item-form');
    const itemsList = document.getElementById('items-list');

    if (itemForm && itemsList) {
        // Handle item addition via AJAX
        itemForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const formData = new FormData(itemForm);
            const wishlistId = formData.get('wishlist_id');

            fetch('/api/items/add', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Add the new item to the list without page reload
                    const newItem = createItemElement(data.item);
                    itemsList.appendChild(newItem);

                    // Clear the form
                    document.getElementById('item_name').value = '';
                    document.getElementById('item_description').value = '';

                    // Show success message
                    showNotification('Item added successfully', 'success');
                } else {
                    showNotification(data.message || 'Failed to add item', 'error');
                }
            })
            .catch(error => {
                console.error('Error:', error);
                showNotification('An error occurred', 'error');
            });
        });

        // Handle item deletion via event delegation
        itemsList.addEventListener('click', function(e) {
            if (e.target.classList.contains('delete-item-btn')) {
                e.preventDefault();

                if (confirm('Are you sure you want to delete this item?')) {
                    const itemId = e.target.dataset.itemId;
                    const itemElement = e.target.closest('.wishlist-item');

                    fetch(`/api/items/delete`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: `item_id=${itemId}`
                    })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            // Remove the item from the DOM
                            itemElement.remove();
                            showNotification('Item deleted successfully', 'success');
                        } else {
                            showNotification(data.message || 'Failed to delete item', 'error');
                        }
                    })
                    .catch(error => {
                        console.error('Error:', error);
                        showNotification('An error occurred', 'error');
                    });
                }
            }
        });
    }

    // Toggle add item form
    const addItemToggle = document.getElementById('add-item-toggle');
    const addItemFormContainer = document.getElementById('add-item-form-container');
    const cancelAddItem = document.getElementById('cancel-add-item');

    if (addItemToggle && addItemFormContainer) {
        addItemToggle.addEventListener('click', function() {
            addItemFormContainer.style.display = 'block';
            document.getElementById('item_name').focus();
        });

        if (cancelAddItem) {
            cancelAddItem.addEventListener('click', function() {
                addItemFormContainer.style.display = 'none';
                document.getElementById('item_name').value = '';
                document.getElementById('item_description').value = '';
            });
        }
    }

    // Update createItemElement function to match the new UI
    window.createItemElement = function(item) {
        const article = document.createElement('article');
        article.className = 'wishlist-item';
        article.dataset.itemId = item.id;

        const title = document.createElement('h3');
        title.className = 'item-title';
        title.textContent = item.name;
        article.appendChild(title);

        if (item.description) {
            const description = document.createElement('p');
            description.className = 'item-description';
            description.textContent = item.description;
            article.appendChild(description);
        }

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'button button-destructive delete-item-btn';
        deleteBtn.dataset.itemId = item.id;
        deleteBtn.textContent = 'Delete';
        article.appendChild(deleteBtn);

        return article;
    };

    // Theme toggle functionality
    const themeToggle = document.getElementById('theme-toggle');

    if (themeToggle) {
        themeToggle.addEventListener('click', function() {
            document.body.classList.toggle('dark');

            // Save preference to localStorage
            const isDarkMode = document.body.classList.contains('dark');
            localStorage.setItem('darkMode', isDarkMode ? 'true' : 'false');
        });

        // Check for saved theme preference
        const savedTheme = localStorage.getItem('darkMode');
        if (savedTheme === 'true') {
            document.body.classList.add('dark');
        }
    }

    // Enhanced notification system
    function showNotification(message, type = 'default', duration = 3000) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;

        const content = document.createElement('div');
        content.className = 'notification-content';
        content.textContent = message;

        const closeBtn = document.createElement('button');
        closeBtn.className = 'notification-close';
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', () => {
            notification.style.opacity = '0';
            setTimeout(() => {
                notification.remove();
            }, 300);
        });

        notification.appendChild(content);
        notification.appendChild(closeBtn);
        document.body.appendChild(notification);

        // Auto-remove after duration
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, duration);
    }

    // Make the showNotification function globally available
    window.showNotification = showNotification;
});
