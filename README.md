# FrameLog

Est-ce que ça vaut le coup d’activer la Frame Generation si je gagne 40 FPS mais que le jeu répond moins vite ?

C’est le genre de question que je voulais pouvoir trancher en gardant mes essais sous les yeux. Dans FrameLog, je note le jeu, la config, les réglages et les chiffres relevés en jeu. Ensuite, je peux rouvrir deux essais et voir ce qui a changé.

## Essayer sans installation

Ouvre `index.html` après avoir décompressé le projet. Les douze tests du **Mode démo** sont fictifs. Tu peux t’en servir pour découvrir le comparateur, puis passer dans **Mes tests** quand tu veux. Les deux historiques restent séparés.

Les mesures se saisissent à la main. Le bouton ⚙️ permet d’enregistrer ta config pour les prochains essais. Si ton processeur ou ta carte graphique manque dans la liste, choisis **Autre…**.

La version HTML garde les tests dans le navigateur. Si tu changes de navigateur ou d’adresse, tu risques de retrouver un journal vide. Certains navigateurs limitent aussi le stockage des fichiers locaux. Pense à exporter tes résultats avant d’effacer les données du site.

## Faire un comparatif

1. Lance un jeu et note les FPS moyens, le *1 % low* et la latence. Pour te souvenir du passage, ajoute une note comme « trajet de nuit en centre-ville ».
2. Ouvre la fiche de ce test et clique sur **Reprendre**. La config est déjà remplie et les mesures sont vierges.
3. Change une option, refais le même trajet et saisis les nouveaux résultats.
4. Dans **Comparer**, place le premier essai en A et le second en B.

Le *1 % low* donne une idée de la fluidité dans les passages les plus lents. Garde le même outil de mesure pour les deux essais. Pour la latence, vérifie aussi que tu compares le même type de délai.

Les pourcentages prennent A comme référence. De 80 à 100 FPS, tu gagnes 25 %. Dans l’autre sens, tu perds 20 %. Si la référence vaut zéro, FrameLog donne l’écart en FPS ou en millisecondes.

## Retrouver un résultat

Les cartes résument le journal actif. Le graphique montre les douze derniers tests du jeu sélectionné. Dans **Historique**, tu peux chercher un jeu, un composant ou même un mot dans les notes, avec ou sans accents.

Le contenu de l’export CSV dépend de la page ouverte.

| Page | Tests exportés |
| --- | --- |
| Vue d’ensemble | Tout le journal actif |
| Historique | Tous les résultats filtrés, y compris les pages suivantes |
| Comparer | Les deux essais affichés |

## Lancer la version PHP et MySQL

Depuis le dossier qui contient `compose.yaml`, avec Docker Compose installé, lance la commande suivante.

```bash
docker compose up -d --build
```

Ouvre [localhost:8080](http://localhost:8080/) et sélectionne **Mes tests**. La mention **Base de données MySQL** en bas de page confirme que tu es sur la version PHP. L’adresse `/index.html` ouvre la version autonome, qui garde son propre historique.

Au premier lancement, MySQL crée la table à partir de [schema.sql](database/schema.sql). Les résultats restent dans le volume Docker après `docker compose down`. La config par défaut et le thème sont propres à chaque navigateur.

Le serveur écoute sur `127.0.0.1`. Il est conçu pour un usage individuel en local, sans compte utilisateur. Garde l’API privée. Tu peux définir `FRAMELOG_PORT` et `DB_PASSWORD` dans un fichier `.env` avant la première installation.

<details>
<summary>J’ai déjà une ancienne base sans les colonnes de mémoire et de stockage</summary>

Après le démarrage des services, exécute cette commande une seule fois dans Git Bash, à la racine du projet.

```bash
docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql -u "$MYSQL_USER" "$MYSQL_DATABASE"' < database/upgrade.sql
```

Les anciennes mesures restent en place. Les champs manquants indiquent « Non précisé ». La version HTML fait cette adaptation à la lecture.

</details>

## Où modifier le code

- [hardware.js](public/hardware.js) contient les familles de composants et les menus des deux formulaires.
- [benchmarks.js](public/benchmarks.js) regroupe les calculs, la recherche, la validation et le CSV.
- [dashboard.js](public/dashboard.js) dessine les courbes et [compare.js](public/compare.js) affiche les écarts.
- [app.js](public/app.js) gère la navigation, les formulaires et l’historique.
- [storage.js](public/storage.js) lit et écrit les tests dans le navigateur ou via [api.php](public/api.php).

Côté PHP, le [contrôleur](app/Controllers/BenchmarkController.php) vérifie la saisie et le [modèle](app/Models/Benchmark.php) exécute les requêtes préparées avec PDO. L’API renvoie le journal complet en lecture, la fiche concernée après un ajout ou une modification, et l’identifiant après une suppression. En cas de mise à jour, garde les fichiers PHP et JavaScript de la même version.

## Tests

Pour tester les calculs, le stockage et la recherche avec Node.js 20 ou plus récent, lance la commande suivante. Aucune installation de paquet n’est nécessaire.

```bash
node --test tests/benchmarks.js
```

Pour tester PHP avec MySQL une fois les conteneurs lancés, utilise les tables temporaires prévues par le script.

```bash
docker compose exec web php tests/benchmarks.php --mysql
```

Avec PHP 8.4 et le pilote `pdo_sqlite`, tu peux aussi lancer `php tests/benchmarks.php` sur une base en mémoire.

## GitHub Pages

Place le contenu de l’archive à la racine du dépôt. Dans **Settings → Pages**, sélectionne la branche principale et le dossier racine. GitHub Pages ouvre la version HTML. Chaque visiteur garde ses tests dans son navigateur.

[Yanisse](https://github.com/yanisseuh) · [Licences de Chart.js, Lucide, Inter et Space Grotesk](public/assets/licenses/)
