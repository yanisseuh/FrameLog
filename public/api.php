<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/Models/Benchmark.php';
require_once __DIR__ . '/../app/Controllers/BenchmarkController.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

session_name('framelog');
if (!session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Strict', 'use_strict_mode' => true])) {
    respond(500, ['error' => 'Impossible de démarrer la session.']);
}
$token = $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
session_write_close();
$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['GET', 'POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    respond(405, ['error' => 'Méthode non autorisée.']);
}

try {
    $data = [];
    if ($method !== 'GET') {
        if (!hash_equals($token, $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
            respond(403, ['error' => 'Session expirée. Recharge la page.']);
        }
        if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
            respond(415, ['error' => 'Format JSON requis.']);
        }
        $raw = file_get_contents('php://input', false, null, 0, 16385);
        if (strlen($raw) > 16384) respond(413, ['error' => 'Requête trop longue.']);
        $data = json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
        if (!is_array($data)) respond(400, ['error' => 'Objet JSON attendu.']);
    }
    $db = new PDO(
        'mysql:host=' . getenv('DB_HOST') . ';dbname=' . getenv('DB_NAME') . ';charset=utf8mb4',
        getenv('DB_USER'), getenv('DB_PASSWORD'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
    $controller = new BenchmarkController(new Benchmark($db));
    $result = $controller->handle($method, $data);
    respond($method === 'POST' ? 201 : 200, $result + ['token' => $token]);
} catch (JsonException $error) {
    respond(400, ['error' => 'Contenu JSON invalide.']);
} catch (InvalidArgumentException $error) {
    respond(422, ['error' => $error->getMessage()]);
} catch (OutOfBoundsException $error) {
    respond(404, ['error' => $error->getMessage()]);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(500, ['error' => 'Opération impossible. Vérifie la connexion à la base.']);
}
