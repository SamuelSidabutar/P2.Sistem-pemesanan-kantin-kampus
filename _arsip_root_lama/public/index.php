<?php
declare(strict_types=1);

$basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
if ($basePath === '/' || $basePath === '.') {
    $basePath = '';
}
define('BASE_URL', $basePath);
define('ROOT_PATH', dirname(__DIR__));

require_once ROOT_PATH . '/config/database.php';
require_once ROOT_PATH . '/app/Middleware/AuthMiddleware.php';
require_once ROOT_PATH . '/app/Controllers/AuthController.php';

AuthMiddleware::startSession();

$pdo = Database::getConnection(); // sesuaikan dengan nama method/variabel di config/database.php
require ROOT_PATH . '/routes/web.php';