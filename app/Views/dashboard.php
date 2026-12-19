<?php
// La démo autonome et l’application PHP partagent exactement le même écran.
$template = file_get_contents(__DIR__ . '/../../public/index.html');
echo str_replace('data-storage="local"', 'data-storage="mysql"', $template);
