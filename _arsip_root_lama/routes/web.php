<?php
declare(strict_types=1);

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
if (BASE_URL !== '' && str_starts_with($uri, BASE_URL)) {
    $uri = substr($uri, strlen(BASE_URL));
}
$uri = '/' . trim($uri, '/');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$auth = new AuthController(pdo);

switch ($uri) {
    case '/':
    case '/katalog':
        require ROOT_PATH . '/app/Views/katalog.php';
        break;

    case '/login':
        if ($method === 'POST') {
            $res = $auth->login($_POST['email'] ?? '', $_POST['password'] ?? '');
            if ($res['ok']) {
                $target = match ($res['role']) {
                    'penjual' => BASE_URL . '/penjual/pesanan',
                    'kasir'   => BASE_URL . '/kasir/pembayaran',
                    'admin'   => BASE_URL . '/admin/dashboard',
                    default   => BASE_URL . '/katalog',
                };
                header('Location: ' . $target);
                exit;
            }
            $error = $res['message'];
        }
        require ROOT_PATH . '/app/Views/auth/login.php';
        break;

    case '/register':
        if ($method === 'POST') {
            $res = $auth->registerPembeli(
                $_POST['nama'] ?? '',
                $_POST['email'] ?? '',
                $_POST['password'] ?? ''
            );
            if ($res['ok']) {
                header('Location: ' . BASE_URL . '/login?registered=1');
                exit;
            }
            $error = $res['message'];
        }
        require ROOT_PATH . '/app/Views/auth/register.php';
        break;

    case '/logout':
        $auth->logout();
        header('Location: ' . BASE_URL . '/login');
        exit;

    case '/keranjang':
        AuthMiddleware::requireRole(['pembeli']);
        require ROOT_PATH . '/app/Views/keranjang.php';
        break;

    case '/checkout':
        AuthMiddleware::requireRole(['pembeli']);
        require ROOT_PATH . '/app/Controllers/CheckoutController.php';
        break;

    case '/penjual/pesanan':
        AuthMiddleware::requireRole(['penjual', 'admin']);
        require ROOT_PATH . '/app/Views/penjual/pesanan.php';
        break;

    case '/kasir/pembayaran':
        AuthMiddleware::requireRole(['kasir', 'admin']);
        require ROOT_PATH . '/app/Views/kasir/pembayaran.php';
        break;

    default:
        http_response_code(404);
        echo '404 - Halaman tidak ditemukan';
        break;
}