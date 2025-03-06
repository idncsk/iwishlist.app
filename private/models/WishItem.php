<?php
class WishItem {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Create a new wishlist item
     *
     * @param int $wishlistId Wishlist ID
     * @param string $name Item name
     * @param string $description Item description (optional)
     * @return int|false Item ID on success, false on failure
     */
    public function create($wishlistId, $name, $description = null) {
        try {
            $stmt = $this->pdo->prepare("
                INSERT INTO wishlist_items (wishlist_id, name, description)
                VALUES (?, ?, ?)
            ");

            $stmt->execute([$wishlistId, $name, $description]);

            return $this->pdo->lastInsertId();
        } catch (PDOException $e) {
            error_log("Item creation error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Get item by ID
     *
     * @param int $id Item ID
     * @return array|false Item data or false if not found
     */
    public function getById($id) {
        $stmt = $this->pdo->prepare("
            SELECT * FROM wishlist_items WHERE id = ?
        ");
        $stmt->execute([$id]);

        return $stmt->fetch();
    }

    /**
     * Get all items for a wishlist
     *
     * @param int $wishlistId Wishlist ID
     * @return array Items
     */
    public function getAllForWishlist($wishlistId) {
        $stmt = $this->pdo->prepare("
            SELECT * FROM wishlist_items
            WHERE wishlist_id = ?
            ORDER BY created_at ASC
        ");
        $stmt->execute([$wishlistId]);

        return $stmt->fetchAll();
    }

    /**
     * Update item
     *
     * @param int $id Item ID
     * @param array $data Item data to update
     * @return bool True on success, false on failure
     */
    public function update($id, $data) {
        try {
            $fields = [];
            $values = [];

            foreach ($data as $key => $value) {
                if (in_array($key, ['name', 'description'])) {
                    $fields[] = "$key = ?";
                    $values[] = $value;
                }
            }

            if (empty($fields)) {
                return false;
            }

            $values[] = $id;

            $stmt = $this->pdo->prepare("
                UPDATE wishlist_items
                SET " . implode(', ', $fields) . "
                WHERE id = ?
            ");

            return $stmt->execute($values);
        } catch (PDOException $e) {
            error_log("Item update error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Delete item
     *
     * @param int $id Item ID
     * @return bool True on success, false on failure
     */
    public function delete($id) {
        try {
            $stmt = $this->pdo->prepare("DELETE FROM wishlist_items WHERE id = ?");
            return $stmt->execute([$id]);
        } catch (PDOException $e) {
            error_log("Item deletion error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Pick an item
     *
     * @param int $id Item ID
     * @param int $userId User ID
     * @return bool True on success, false on failure
     */
    public function pickItem($id, $userId) {
        try {
            // Check if item is already picked
            $item = $this->getById($id);
            if (!$item || $item['picked_by']) {
                return false;
            }

            $stmt = $this->pdo->prepare("
                UPDATE wishlist_items
                SET picked_by = ?
                WHERE id = ?
            ");

            return $stmt->execute([$userId, $id]);
        } catch (PDOException $e) {
            error_log("Item pick error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Unpick an item
     *
     * @param int $id Item ID
     * @param int $userId User ID (to verify ownership)
     * @return bool True on success, false on failure
     */
    public function unpickItem($id, $userId) {
        try {
            // Check if item is picked by this user
            $item = $this->getById($id);
            if (!$item || $item['picked_by'] != $userId) {
                return false;
            }

            $stmt = $this->pdo->prepare("
                UPDATE wishlist_items
                SET picked_by = NULL
                WHERE id = ?
            ");

            return $stmt->execute([$id]);
        } catch (PDOException $e) {
            error_log("Item unpick error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Get all items picked by a user
     *
     * @param int $userId User ID
     * @return array Picked items
     */
    public function getPickedByUser($userId) {
        $stmt = $this->pdo->prepare("
            SELECT i.*, w.name as wishlist_name, w.short_url
            FROM wishlist_items i
            JOIN wishlists w ON i.wishlist_id = w.id
            WHERE i.picked_by = ?
            ORDER BY i.updated_at DESC
        ");
        $stmt->execute([$userId]);

        return $stmt->fetchAll();
    }
}
