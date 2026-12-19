<?php
declare(strict_types=1);

final class BenchmarkController
{
    public function __construct(private Benchmark $model) {}

    public function handle(string $method, array $body): array
    {
        if ($method === 'GET') {
            return ['tests' => $this->model->all()];
        }
        if ($method === 'POST') {
            $test = $this->validate($body);
            $test['id'] = $this->model->create($test);
            return ['test' => $test];
        }
        if ($method !== 'PUT' && $method !== 'DELETE') {
            throw new InvalidArgumentException('Méthode inconnue.');
        }

        $id = $body['id'] ?? null;
        if (!is_int($id) || $id < 1) {
            throw new InvalidArgumentException('Identifiant invalide.');
        }
        if ($method === 'DELETE') {
            $this->model->delete($id);
            return ['test' => ['id' => $id]];
        }

        $test = $this->validate($body);
        $this->model->update($id, $test);
        return ['test' => ['id' => $id] + $test];
    }

    private function validate(array $body): array
    {
        $data = [];
        $lengths = [
            'game' => 80, 'gpu' => 80, 'cpu' => 80, 'resolution' => 40, 'preset' => 40,
            'upscaler' => 50, 'framegen' => 40, 'notes' => 500,
            'ram' => 40, 'ddr' => 40, 'speed' => 40, 'vram' => 40, 'disk' => 40
        ];
        foreach ($lengths as $key => $limit) {
            $optional = in_array($key, ['ram','ddr','speed','vram','disk'], true);
            $text = $body[$key] ?? ($optional ? 'Non précisé' : '');
            if (!is_string($text) || preg_match_all('/./us', $text) > $limit) {
                throw new InvalidArgumentException('Texte invalide ou trop long.');
            }
            $data[$key] = trim($text);
            if ($key !== 'notes' && $data[$key] === '') {
                throw new InvalidArgumentException('Un champ obligatoire est vide.');
            }
        }

        $time = $body['testedAt'] ?? null;
        if (!is_string($time) || !preg_match('/^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$/D', $time)) {
            throw new InvalidArgumentException('Format de date invalide.');
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $time, new DateTimeZone('UTC'));
        if (!$date || $date->format('Y-m-d\TH:i') !== $time) {
            throw new InvalidArgumentException('Date invalide.');
        }
        $data['testedAt'] = $time;

        foreach (['fps', 'low', 'latency'] as $key) {
            $number = $body[$key] ?? null;
            if ((!is_int($number) && !is_float($number)) || !is_finite($number)
                || $number < 0 || $number > 9999 || round($number, 2) != $number) {
                throw new InvalidArgumentException('Mesure invalide.');
            }
            $data[$key] = (float) $number;
        }
        if ($data['fps'] <= 0 || $data['low'] > $data['fps']) {
            throw new InvalidArgumentException('Vérifie les FPS et le 1 % low.');
        }
        return $data;
    }
}
