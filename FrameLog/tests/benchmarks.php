<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/Models/Benchmark.php';
require_once __DIR__ . '/../app/Controllers/BenchmarkController.php';

function check(bool $valid, string $case): void
{
    if (!$valid) {
        throw new RuntimeException("Échec du test — $case");
    }
}

function rejects(callable $run, string $expected): void
{
    try {
        $run();
    } catch (Throwable $e) {
        if ($e instanceof $expected) {
            return;
        }
        throw $e;
    }
    throw new RuntimeException("Exception attendue — $expected");
}

if (in_array('--mysql', $argv, true)) {
    $db = new PDO(
        'mysql:host=' . getenv('DB_HOST') . ';dbname=' . getenv('DB_NAME') . ';charset=utf8mb4',
        getenv('DB_USER'), getenv('DB_PASSWORD'),
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
    );
    // La table temporaire masque la table réelle uniquement pour cette connexion.
    $db->exec('CREATE TEMPORARY TABLE benchmark_template LIKE benchmarks');
    $db->exec('CREATE TEMPORARY TABLE benchmarks LIKE benchmark_template');
} else {
    $db = new PDO('sqlite::memory:');
    $db->exec('CREATE TABLE benchmarks (
        id INTEGER PRIMARY KEY AUTOINCREMENT, game TEXT, testedAt TEXT, gpu TEXT, cpu TEXT, ram TEXT, ddr TEXT, speed TEXT, vram TEXT, disk TEXT,
        resolution TEXT, preset TEXT, upscaler TEXT, framegen TEXT,
        fps REAL, low REAL, latency REAL, notes TEXT
    )');
}

$api = new BenchmarkController(new Benchmark($db));
$sample = [
    'game' => "  L'essai  ", 'testedAt' => '2024-02-29T18:05',
    'gpu' => 'RTX 4080 SUPER', 'cpu' => 'Ryzen 9 7900X',
    'resolution' => '1440p', 'preset' => 'Élevé', 'upscaler' => 'Natif',
    'framegen' => 'Désactivée', 'fps' => 105.75, 'low' => 80, 'latency' => 14.5,
    'notes' => "Séquence 1 — scène de nuit\nAprès la mise à jour."
];

check($api->handle('GET', [])['tests'] === [], 'base vide');
$first = $api->handle('POST', $sample)['test'];
check($first['game'] === "L'essai" && $first['notes'] === $sample['notes'], 'texte et accents');
check($first['testedAt'] === $sample['testedAt'], 'aller-retour de la date');
check($first['fps'] === 105.75 && $first['low'] === 80.0 && $first['latency'] === 14.5, 'précision');

check($first['ram'] === 'Non précisé', 'ancienne configuration');
$created = $api->handle('POST', ['ram' => '64 Go', 'testedAt' => '2024-03-01T10:00', 'fps' => 120] + $sample);
check(array_keys($created) === ['test'], 'seul le nouveau test est renvoyé');
$list = $api->handle('GET', [])['tests'];
check(count($list) === 2 && $list[1]['id'] === $first['id'], 'tri par date');
$second = $list[0];
check($second['ram'] === '64 Go', 'capacité RAM');
$edited = ['fps' => 140, 'latency' => 0] + $second;
$updated = $api->handle('PUT', $edited);
$list = $api->handle('GET', [])['tests'];
check($list[0]['fps'] === 140.0 && $list[1] == $first, 'modification ciblée');
check($api->handle('PUT', $edited) === $updated, 'modification sans changement');

$invalid = [
    ['game' => '  '], ['gpu' => str_repeat('a', 81)], ['cpu' => []],
    ['testedAt' => '2026-02-29T12:00'], ['testedAt' => '2026-06-05T25:00'],
    ['fps' => 0], ['fps' => 10000], ['fps' => '120'], ['low' => 108], ['low' => -1],
    ['latency' => 0.001], ['latency' => -1], ['notes' => str_repeat('é', 501)]
];
foreach ($invalid as $patch) {
    rejects(fn() => $api->handle('POST', $patch + $sample), InvalidArgumentException::class);
}
rejects(fn() => $api->handle('DELETE', ['id' => '1']), InvalidArgumentException::class);
rejects(fn() => $api->handle('PUT', $sample), InvalidArgumentException::class);
rejects(fn() => $api->handle('PATCH', []), InvalidArgumentException::class);
check($api->handle('GET', [])['tests'] === $list, 'aucune écriture après un refus');
$api->handle('DELETE', $first);
check($api->handle('GET', [])['tests'] === [$list[0]], 'suppression ciblée');
rejects(fn() => $api->handle('DELETE', $first), OutOfBoundsException::class);
rejects(fn() => $api->handle('PUT', $first), OutOfBoundsException::class);
$api->handle('DELETE', $second);
check($api->handle('GET', [])['tests'] === [], 'suppression du dernier test');
echo 'OK — contrôleur et modèle PDO (' . $db->getAttribute(PDO::ATTR_DRIVER_NAME) . ')' . PHP_EOL;
