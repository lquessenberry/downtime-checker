# Resolve on the request. A stopped CMS drops this .internal name, and a
# literal proxy_pass then makes nginx exit before it can serve the landing.
resolver [fdaa::3]:53 valid=10s ipv6=on;
# Route through the CMS public hostname so Fly's edge auto-starts the CMS when
# it has stopped while idle. Over .internal a stopped CMS does not resolve and
# login/signup returned 502 (Dec 25, 2026). Original: http://globalstatus-cms-stage.internal:8080
set $gs_cms_upstream globalstatus-cms-stage.fly.dev;
proxy_pass https://$gs_cms_upstream;
proxy_ssl_server_name on;
proxy_ssl_name globalstatus-cms-stage.fly.dev;
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto https;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header Cookie $http_cookie;
proxy_redirect http://globalstatus-cms-stage.internal:8080/ https://$host/;
proxy_connect_timeout 5s;
proxy_read_timeout 120s;
