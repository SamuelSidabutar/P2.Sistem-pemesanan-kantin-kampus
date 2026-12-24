<?php
declare(strict_types=1);

$basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/');
if ($basePath === '/' || $basePath === '.') {
    $basePath = '';
}
define('BASE_URL', $basePath);
define('ROOT_PATH', dirname(__DIR__));

$pdo = require ROOT_PATH . '/config/database.php';
if (!($pdo instanceof PDO) && isset($GLOBALS['pdo']) && $GLOBALS['pdo'] instanceof PDO) {
    $pdo = $GLOBALS['pdo'];
}

require_once ROOT_PATH . '/app/Middleware/AuthMiddleware.php';
require_once ROOT_PATH . '/app/Controllers/AuthController.php';

AuthMiddleware::startSession();
require ROOT_PATH . '/routes/web.php';