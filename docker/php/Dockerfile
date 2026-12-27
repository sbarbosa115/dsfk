ARG PHP_VERSION=8.6
FROM php:${PHP_VERSION}-apache

ARG UID=1000
ARG GID=1000

# The PHP 8.6 image has OPcache compiled in and no longer brings mbstring. mb_ereg_* (deprecated in 8.6) stays out.
RUN apt-get update && apt-get install -y --no-install-recommends \
        git unzip libicu-dev libzip-dev \
    && docker-php-ext-configure mbstring --disable-mbregex \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql intl zip mbstring \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Run Apache as the host user so files created in the bind mount stay editable.
RUN groupmod -o -g ${GID} www-data && usermod -o -u ${UID} -g ${GID} www-data \
    && mkdir -p /var/www/.composer && chown -R www-data:www-data /var/www

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY vhost.conf /etc/apache2/sites-available/000-default.conf
COPY php.ini /usr/local/etc/php/conf.d/app.ini

WORKDIR /var/www/backend
