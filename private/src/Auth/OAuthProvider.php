<?php
namespace DarujMi\Auth;

class OAuthProvider {
    private $pdo;

    public function __construct($pdo) {
        $this->pdo = $pdo;
    }

    /**
     * Register or login a user via OAuth
     *
     * @param string $email User email
     * @param string $provider OAuth provider (google, facebook, github)
     * @param string $oauthId OAuth ID
     * @param string $name User name (optional)
     * @return int|false User ID on success, false on failure
     */
    public function login($email, $provider, $oauthId, $name = null) {
        try {
            // Check if user exists with this email
            $stmt = $this->pdo->prepare("SELECT id, oauth_provider, oauth_id FROM users WHERE email = ?");
            $stmt->execute([$email]);

            if ($stmt->rowCount() > 0) {
                // User exists
                $user = $stmt->fetch();

                // If user has no OAuth info or different provider, update it
                if (!$user['oauth_provider'] || !$user['oauth_id'] ||
                    $user['oauth_provider'] !== $provider || $user['oauth_id'] !== $oauthId) {

                    $stmt = $this->pdo->prepare("
                        UPDATE users
                        SET oauth_provider = ?, oauth_id = ?
                        WHERE id = ?
                    ");
                    $stmt->execute([$provider, $oauthId, $user['id']]);
                }

                return $user['id'];
            } else {
                // Create new user
                $stmt = $this->pdo->prepare("
                    INSERT INTO users (email, name, oauth_provider, oauth_id)
                    VALUES (?, ?, ?, ?)
                ");
                $stmt->execute([$email, $name, $provider, $oauthId]);

                return $this->pdo->lastInsertId();
            }
        } catch (\PDOException $e) {
            error_log("OAuth login error: " . $e->getMessage());
            return false;
        }
    }
}
