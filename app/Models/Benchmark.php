<?php
declare(strict_types=1);

final class Benchmark
{
    public function __construct(private PDO $db) {}

    public function all(): array
    {
        $statement = $this->db->query('SELECT * FROM benchmarks ORDER BY testedAt DESC, id DESC');
        $rows = $statement->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['testedAt'] = str_replace(' ', 'T', substr($row['testedAt'], 0, 16));
            foreach (['fps', 'low', 'latency'] as $key) {
                $row[$key] = (float) $row[$key];
            }
        }
        return $rows;
    }

    public function create(array $data): int
    {
        $data['testedAt'] = str_replace('T', ' ', $data['testedAt']) . ':00';
        $sql = 'INSERT INTO benchmarks
                (game, testedAt, gpu, cpu, ram, ddr, speed, vram, disk, resolution, preset, upscaler, framegen, fps, low, latency, notes)
                VALUES (:game, :testedAt, :gpu, :cpu, :ram, :ddr, :speed, :vram, :disk, :resolution, :preset, :upscaler, :framegen, :fps, :low, :latency, :notes)';
        $this->db->prepare($sql)->execute($data);
        return (int) $this->db->lastInsertId();
    }

    public function update(int $id, array $data): void
    {
        $data['testedAt'] = str_replace('T', ' ', $data['testedAt']) . ':00';
        $sql = 'UPDATE benchmarks SET game=:game, testedAt=:testedAt, gpu=:gpu, cpu=:cpu,
                ram=:ram, ddr=:ddr, speed=:speed, vram=:vram, disk=:disk,
                resolution=:resolution, preset=:preset, upscaler=:upscaler, framegen=:framegen,
                fps=:fps, low=:low, latency=:latency, notes=:notes WHERE id=:id';
        $statement = $this->db->prepare($sql);
        $statement->execute($data + ['id' => $id]);
        // MySQL renvoie aussi zéro si les valeurs sont inchangées.
        if ($statement->rowCount() === 0) {
            $check = $this->db->prepare('SELECT id FROM benchmarks WHERE id = ?');
            $check->execute([$id]);
            if (!$check->fetchColumn()) {
                throw new OutOfBoundsException('Ce test n’existe plus.');
            }
        }
    }

    public function delete(int $id): void
    {
        $statement = $this->db->prepare('DELETE FROM benchmarks WHERE id = ?');
        $statement->execute([$id]);
        if ($statement->rowCount() === 0) {
            throw new OutOfBoundsException('Ce test n’existe plus.');
        }
    }
}
