<?php
declare(strict_types=1);

class AuthMiddleware
{
    public static function startSession(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            session_set_cookie_params([
                'lifetime' => 0,
                'path' => '/',
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
            session_start();
        }
    }

    public static function user(): ?array
    {
        self::startSession();
        return $_SESSION['user'] ?? null;
    }

    public static function requireLogin(): void
    {
        if (self::user() === null) {
            header('Location: /login');
            exit;
        }
    }

    public static function requireRole(array $allowedRoles): void
    {
        self::requireLogin();
        $role = $_SESSION['user']['role'] ?? '';
        if (!in_array($role, $allowedRoles, true)) {
            http_response_code(403);
            echo '403 Forbidden - Akses ditolak untuk role ini.';
            exit;
        }
    }
}