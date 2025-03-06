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
});
