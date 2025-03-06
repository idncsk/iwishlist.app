<?php
class User {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Get user by ID
     *
     * @param int $id User ID
     * @return array|false User data or false if not found
     */
    public function getById($id) {
        $stmt = $this->pdo->prepare("
            SELECT id, email, name, created_at
            FROM users
            WHERE id = ?
        ");
        $stmt->execute([$id]);

        return $stmt->fetch();
    }

    /**
     * Get user by email
     *
     * @param string $email User email
     * @return array|false User data or false if not found
     */
    public function getByEmail($email) {
        $stmt = $this->pdo->prepare("
            SELECT id, email, name, created_at
            FROM users
            WHERE email = ?
        ");
        $stmt->execute([$email]);

        return $stmt->fetch();
    }

    /**
     * Update user profile
     *
     * @param int $id User ID
     * @param array $data User data to update
     * @return bool True on success, false on failure
     */
    public function update($id, $data) {
        try {
            $fields = [];
            $values = [];

            foreach ($data as $key => $value) {
                if (in_array($key, ['name', 'email'])) {
                    $fields[] = "$key = ?";
                    $values[] = $value;
                }
            }

            if (empty($fields)) {
                return false;
            }

            $values[] = $id;

            $stmt = $this->pdo->prepare("
                UPDATE users
                SET " . implode(', ', $fields) . "
                WHERE id = ?
            ");

            return $stmt->execute($values);
        } catch (PDOException $e) {
            error_log("User update error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Change user password
     *
     * @param int $id User ID
     * @param string $newPassword New password
     * @return bool True on success, false on failure
     */
    public function changePassword($id, $newPassword) {
        try {
            $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

            $stmt = $this->pdo->prepare("
                UPDATE users
                SET password = ?
                WHERE id = ?
            ");

            return $stmt->execute([$hashedPassword, $id]);
        } catch (PDOException $e) {
            error_log("Password change error: " . $e->getMessage());
            return false;
        }
    }
}
