<?php
class WishList {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Create a new wishlist
     *
     * @param int $userId User ID
     * @param string $name Wishlist name
     * @param string $expirationDate Expiration date (Y-m-d H:i:s)
     * @param string $description Wishlist description (optional)
     * @param string $accessLevel Access level (public, protected, private)
     * @param string $password Password for protected/private lists (optional)
     * @return int|false Wishlist ID on success, false on failure
     */
    public function create($userId, $name, $expirationDate, $description = null, $accessLevel = 'public', $password = null) {
        try {
            $shortUrl = generateShortUrl($this->pdo);

            // Hash password if provided
            $hashedPassword = null;
            if ($password && ($accessLevel === 'protected' || $accessLevel === 'private')) {
                $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
            }

            $stmt = $this->pdo->prepare("
                INSERT INTO wishlists (user_id, name, description, access_level, password, expiration_date, short_url)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");

            $stmt->execute([
                $userId,
                $name,
                $description,
                $accessLevel,
                $hashedPassword,
                $expirationDate,
                $shortUrl
            ]);

            return $this->pdo->lastInsertId();
        } catch (PDOException $e) {
            error_log("Wishlist creation error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Get wishlist by ID
     *
     * @param int $id Wishlist ID
     * @return array|false Wishlist data or false if not found
     */
    public function getById($id) {
        $stmt = $this->pdo->prepare("
            SELECT * FROM wishlists WHERE id = ?
        ");
        $stmt->execute([$id]);

        return $stmt->fetch();
    }

    /**
     * Get wishlist by short URL
     *
     * @param string $shortUrl Wishlist short URL
     * @return array|false Wishlist data or false if not found
     */
    public function getByShortUrl($shortUrl) {
        $stmt = $this->pdo->prepare("
            SELECT * FROM wishlists WHERE short_url = ?
        ");
        $stmt->execute([$shortUrl]);

        return $stmt->fetch();
    }

    /**
     * Get all wishlists for a user
     *
     * @param int $userId User ID
     * @return array Wishlists
     */
    public function getAllForUser($userId) {
        $stmt = $this->pdo->prepare("
            SELECT * FROM wishlists
            WHERE user_id = ?
            ORDER BY created_at DESC
        ");
        $stmt->execute([$userId]);

        return $stmt->fetchAll();
    }

    /**
     * Update wishlist
     *
     * @param int $id Wishlist ID
     * @param array $data Wishlist data to update
     * @return bool True on success, false on failure
     */
    public function update($id, $data) {
        try {
            $fields = [];
            $values = [];

            foreach ($data as $key => $value) {
                if (in_array($key, ['name', 'description', 'access_level', 'expiration_date', 'status'])) {
                    $fields[] = "$key = ?";
                    $values[] = $value;
                }
            }

            // Handle password separately
            if (isset($data['password']) && !empty($data['password'])) {
                $fields[] = "password = ?";
                $values[] = password_hash($data['password'], PASSWORD_DEFAULT);
            }

            if (empty($fields)) {
                return false;
            }

            $values[] = $id;

            $stmt = $this->pdo->prepare("
                UPDATE wishlists
                SET " . implode(', ', $fields) . "
                WHERE id = ?
            ");

            return $stmt->execute($values);
        } catch (PDOException $e) {
            error_log("Wishlist update error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Delete wishlist
     *
     * @param int $id Wishlist ID
     * @return bool True on success, false on failure
     */
    public function delete($id) {
        try {
            $stmt = $this->pdo->prepare("DELETE FROM wishlists WHERE id = ?");
            return $stmt->execute([$id]);
        } catch (PDOException $e) {
            error_log("Wishlist deletion error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Check if wishlist is accessible by user
     *
     * @param array $wishlist Wishlist data
     * @param int|null $userId User ID (null if not logged in)
     * @param string|null $password Password for protected/private lists
     * @return bool True if accessible, false otherwise
     */
    public function isAccessible($wishlist, $userId = null, $password = null) {
        // Owner can always access
        if ($userId && $userId === $wishlist['user_id']) {
            return true;
        }

        switch ($wishlist['access_level']) {
            case 'public':
                return true;

            case 'protected':
                // For reading, anyone can access
                return true;

            case 'private':
                // For private lists, need password
                if ($password && password_verify($password, $wishlist['password'])) {
                    return true;
                }
                return false;

            default:
                return false;
        }
    }

    /**
     * Check if user can pick items from wishlist
     *
     * @param array $wishlist Wishlist data
     * @param int|null $userId User ID (null if not logged in)
     * @param string|null $password Password for protected/private lists
     * @return bool True if can pick, false otherwise
     */
    public function canPickItems($wishlist, $userId = null, $password = null) {
        // Owner cannot pick from own list
        if ($userId && $userId === $wishlist['user_id']) {
            return false;
        }

        // Must be logged in to pick
        if (!$userId) {
            return false;
        }

        // List must be active
        if ($wishlist['status'] !== 'active') {
            return false;
        }

        switch ($wishlist['access_level']) {
            case 'public':
                return true;

            case 'protected':
            case 'private':
                // Need password for protected/private lists
                if ($password && password_verify($password, $wishlist['password'])) {
                    return true;
                }
                return false;

            default:
                return false;
        }
    }
}
