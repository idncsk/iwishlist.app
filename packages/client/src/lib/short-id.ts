/**
 * Generate a short, URL-safe ID for wishlists
 * Returns a 6-8 character string using alphanumeric characters
 */
export function generateShortId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * Check if a short ID is valid format
 */
export function isValidShortId(id: string): boolean {
  return /^[a-zA-Z0-9]{6,8}$/.test(id)
}