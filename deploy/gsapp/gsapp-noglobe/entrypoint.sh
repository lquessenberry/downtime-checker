#!/bin/sh
set -eu
mkdir -p /usr/share/noglobe-board/backups
chown -R nobody:nobody /usr/share/noglobe-board
chmod 700 /usr/share/noglobe-board /usr/share/noglobe-board/backups
[ -f /usr/share/noglobe-board/config.json ] && chmod 600 /usr/share/noglobe-board/config.json || true
cat <<'CRON' > /etc/crontabs/root
17 3 * * * su -s /bin/sh nobody -c "/usr/bin/php83 -q /usr/share/nginx/html/board.php backup >> /usr/share/noglobe-board/backup-last.log 2>&1"
CRON
chmod 600 /etc/crontabs/root
/usr/sbin/crond -b -l 8 -L /var/log/crond.log
php-fpm83 -D
exec nginx -g 'daemon off;'
