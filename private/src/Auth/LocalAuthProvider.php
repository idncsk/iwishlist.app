<?php
namespace DarujMi\Auth;

class LocalAuthProvider {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Register a new user with local authentication
     *
     * @param string $email User email
     * @param string $password User password
     * @param string $name User name (optional)
     * @return int|false User ID on success, false on failure
     */
    public function register($email, $password, $name = null) {
        try {
            $stmt = $this->pdo->prepare("SELECT id FROM users WHERE email = ?");
            $stmt->execute([$email]);

            if ($stmt->rowCount() > 0) {
                return false; // Email already exists
            }

            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

            $stmt = $this->pdo->prepare("
                INSERT INTO users (email, password, name)
                VALUES (?, ?, ?)
            ");
            $stmt->execute([$email, $hashedPassword, $name]);

            return $this->pdo->lastInsertId();
        } catch (\PDOException $e) {
            error_log("Registration error: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Login a user with email and password
     *
     * @param string $email User email
     * @param string $password User password
     * @return int|false User ID on success, false on failure
     */
    public function login($email, $password) {
        try {
            $stmt = $this->pdo->prepare("SELECT id, password FROM users WHERE email = ?");
            $stmt->execute([$email]);

            if ($stmt->rowCount() === 0) {
                return false; // User not found
            }

            $user = $stmt->fetch();

            if (password_verify($password, $user['password'])) {
                return $user['id'];
            }

            return false; // Invalid password
        } catch (\PDOException $e) {
            error_log("Login error: " . $e->getMessage());
            return false;
        }
    }
}
