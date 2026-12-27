include /etc/nginx/drupal-proxy.inc;
proxy_hide_header Cache-Control;
proxy_hide_header ETag;
proxy_hide_header Last-Modified;
add_header Cache-Control "private, no-store" always;
add_header Vary "Cookie" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "SAMEORIGIN" always;
