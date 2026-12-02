// Genera dist/Directorio-ONCE.html: un único archivo con CSS y JS dentro,
// que funciona con doble clic (file://) sin servidor ni internet.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { version } = JSON.parse(read('package.json'));

// Orden de dependencias de los módulos.
const modules = ['text.js', 'data.js', 'search.js', 'render.js', 'app.js'];

const js = modules
  .map(name => {
    const code = read(`js/${name}`)
      .replace(/^import\s[^;]+;\s*$/gm, '')
      .replace(/^export\s+/gm, '');
    return `// ---- ${name} ----\n${code}`;
  })
  .join('\n');

const css = read('css/styles.css');

// Política de seguridad: nada puede salir a internet desde la página.
const csp = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "script-src 'unsafe-inline'",
  "img-src data:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join('; ');

let html = read('index.html')
  .replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`)
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${css}\n</style>`)
  .replace(/<script type="module"[^>]*><\/script>/, () => `<script>\n(() => {\n'use strict';\n${js}\n})();\n</script>`)
  .replace('<title>Directorio 11</title>', `<title>Directorio 11</title>\n  <meta name="version" content="${version}">`);

if (html.includes('type="module"') || html.includes('css/styles.css')) {
  throw new Error('No se ha podido incrustar el CSS o el JS.');
}

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'Directorio-ONCE.html');
fs.writeFileSync(out, html);
console.log(`OK ${path.relative(root, out)} (v${version}, ${(html.length / 1024).toFixed(1)} KB)`);
