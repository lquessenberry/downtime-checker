#!/bin/sh
set -eu
mkdir -p /usr/share/bigfoot-board/backups
chown -R nobody:nobody /usr/share/bigfoot-board
chmod 700 /usr/share/bigfoot-board /usr/share/bigfoot-board/backups
[ -f /usr/share/bigfoot-board/config.json ] && chmod 600 /usr/share/bigfoot-board/config.json || true
cat <<'CRON' > /etc/crontabs/root
27 3 * * * su -s /bin/sh nobody -c "/usr/bin/php83 -q /usr/share/nginx/html/board.php backup >> /usr/share/bigfoot-board/backup-last.log 2>&1"
CRON
chmod 600 /etc/crontabs/root
/usr/sbin/crond -b -l 8 -L /var/log/crond.log
php-fpm83 -D
exec nginx -g 'daemon off;'
