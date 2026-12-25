FROM nginx:1.27-alpine

RUN apk add --no-cache \
        php83 php83-fpm php83-json php83-mbstring php83-session php83-opcache \
    && sed -i 's/^listen = .*/listen = 127.0.0.1:9000/' /etc/php83/php-fpm.d/www.conf \
    && printf 'opcache.enable=1\nopcache.validate_timestamps=0\n' > /etc/php83/conf.d/opcache.ini

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY entrypoint.sh /entrypoint.sh
COPY html/ /usr/share/nginx/html/

RUN chmod 755 /entrypoint.sh
EXPOSE 8080
CMD ["/entrypoint.sh"]
