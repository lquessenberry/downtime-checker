<?php
// Generate a VAPID key pair for LOCAL NEWS web push (globalstatus/web-push.php).
// Prints shell-ready lines. Never commit the output; set it as Fly secrets:
//   php scripts/gen-vapid-keys.php > /some/private/file.env   (chmod 600)
// See docs/local-news-push.md, "Secrets and deploy".
define('GSA_RUNNER', true);
require dirname(__DIR__) . '/globalstatus/router.php';
$k = gsa_wp_generate_vapid();
echo 'GS_VAPID_PUBLIC=' . $k['public'] . "\n";
echo 'GS_VAPID_PRIVATE=' . $k['private'] . "\n";
echo "GS_VAPID_SUBJECT=mailto:alerts@globalstatus.app\n";
