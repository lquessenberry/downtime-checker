#!/bin/sh
set -eu
mkdir -p /usr/share/nginx/html/data
chown -R nobody:nobody /usr/share/nginx/html/data
chmod 775 /usr/share/nginx/html/data
cat <<'CRON' > /etc/crontabs/root
*/5 * * * * su -s /bin/sh nobody -c "/usr/bin/php83 -q /usr/share/nginx/html/poll-runner.php aircraft" >> /var/log/gs-cron-aircraft.log 2>&1
*/10 * * * * su -s /bin/sh nobody -c "/usr/bin/php83 -q /usr/share/nginx/html/poll-runner.php grid" >> /var/log/gs-cron-grid.log 2>&1
CRON
chmod 600 /etc/crontabs/root
/usr/sbin/crond -b -l 8 -L /var/log/crond.log
php-fpm83 -D
exec nginx -g 'daemon off;'
