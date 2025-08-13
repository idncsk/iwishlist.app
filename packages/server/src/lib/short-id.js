/**
 * Generate a short, URL-safe ID for wishlist sharing
 * Uses a combination of timestamp and random characters for uniqueness
 * @returns {string} - Short ID (8-12 characters)
 */
function generateShortId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const timestamp = Date.now().toString(36); // Base36 timestamp
  let result = timestamp;

  // Add random characters to ensure uniqueness
  for (let i = 0; i < 4; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return result;
}

/**
 * Validate if a string is a valid short ID format
 * @param {string} id - ID to validate
 * @returns {boolean} - True if valid format
 */
function isValidShortId(id) {
  if (!id || typeof id !== 'string') return false;

  // Check length and character set
  const validChars = /^[A-Za-z0-9]+$/;
  return id.length >= 6 && id.length <= 15 && validChars.test(id);
}

module.exports = {
  generateShortId,
  isValidShortId
};
