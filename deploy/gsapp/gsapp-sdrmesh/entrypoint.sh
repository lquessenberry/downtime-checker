#!/bin/sh
set -eu
php-fpm83 -D
exec nginx -g 'daemon off;'
