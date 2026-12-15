#!/bin/bash
cd "$(dirname "$0")"
{
echo '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PIGD · Painel Inteligente de Gestão de Demandas (protótipo)</title>'
echo '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Serif+Display&display=swap" rel="stylesheet">'
echo '<style>'; cat src/style.css; echo '</style></head><body>'
echo '<div id="app"></div><div id="tv" hidden></div><div id="modal-root"></div><div id="toasts" aria-live="polite"></div><div id="tip" role="tooltip"></div><div id="alarm"></div>'
echo '<script src="pigd-config.js"></script><script>'; cat src/a_core.js src/a2_logo.js src/a3_ms.js src/a4_alarm.js src/b_views.js src/c_views2.js src/d_tv_init.js; echo '</script></body></html>'
} > index.html
node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');const m=h.match(/<script>([\s\S]*)<\/script>/)[1];new Function(m);console.log('syntax ok',h.length)"
