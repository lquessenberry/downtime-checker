# Live gsapp Nginx → CMS staging. Injected as a Fly machine file.
# HTTPS public origin so a restarting CMS can auto-start. Do not use .internal.
proxy_pass https://globalstatus-cms-stage.fly.dev;
proxy_http_version 1.1;
proxy_ssl_server_name on;
proxy_ssl_name globalstatus-cms-stage.fly.dev;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header Cookie $http_cookie;
proxy_set_header Accept-Encoding $http_accept_encoding;
proxy_pass_header Set-Cookie;
proxy_redirect off;
proxy_cache off;
proxy_no_cache 1;
proxy_cache_bypass 1;
proxy_connect_timeout 5s;
proxy_read_timeout 60s;
proxy_next_upstream error timeout http_502 http_503 http_504;
proxy_next_upstream_tries 2;
proxy_buffering off;
# Nested add_header replaces inherited server headers, so repeat them here.
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "SAMEORIGIN" always;
