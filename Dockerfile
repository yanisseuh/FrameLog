FROM php:8.4-apache
RUN docker-php-ext-install pdo_mysql \
    && sed -i 's|/var/www/html|/var/www/html/public|g' /etc/apache2/sites-available/000-default.conf \
    && printf 'DirectoryIndex disabled\nDirectoryIndex index.php\n' > /etc/apache2/mods-enabled/dir.conf \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
WORKDIR /var/www/html
COPY app/ app/
COPY public/ public/
COPY tests/ tests/
