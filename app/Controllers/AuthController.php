<?php
declare(strict_types=1);

class AuthController
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
        AuthMiddleware::startSession();
    }

    public function login(string $email, string $password): array
    {
        $stmt = $this->db->prepare(
            'SELECT id, nama, email, password, role FROM users WHERE email = :email LIMIT 1'
        );
        $stmt->execute(['email' => trim($email)]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password'])) {
            return ['ok' => false, 'message' => 'Email atau password salah.'];
        }

        session_regenerate_id(true);
        $_SESSION['user'] = [
            'id' => (int) $user['id'],
            'nama' => $user['nama'],
            'email' => $user['email'],
            'role' => $user['role'],
        ];

        return ['ok' => true, 'role' => $user['role']];
    }

    public function registerPembeli(string $nama, string $email, string $password): array
    {
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $this->db->prepare(
            'INSERT INTO users (nama, email, password, role) VALUES (:nama, :email, :password, :role)'
        );

        try {
            $stmt->execute([
                'nama' => trim($nama),
                'email' => trim($email),
                'password' => $hash,
                'role' => 'pembeli',
            ]);
            return ['ok' => true, 'id' => (int) $this->db->lastInsertId()];
        } catch (PDOException $e) {
            return ['ok' => false, 'message' => 'Email sudah terdaftar.'];
        }
    }

    public function logout(): void
    {
        AuthMiddleware::startSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'],
                $params['domain'],
                $params['secure'],
                $params['httponly']
            );
        }
        session_destroy();
    }
}