// FOOTBALL CAREER 3D - prepara a pasta www/ para gerar o APK com Capacitor.
// Copia o jogo e baixa o Babylon.js para que o aplicativo funcione sem internet.
// Uso: node tools/preparar-apk.js
const fs = require('fs');
const path = require('path');
const https = require('https');

const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
const BABYLON_URL = 'https://cdn.jsdelivr.net/npm/babylonjs@8.22.2/babylon.js';
const LOADERS_URL = 'https://cdn.jsdelivr.net/npm/babylonjs-loaders@8.22.2/babylonjs.loaders.min.js';

function copy(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const f of fs.readdirSync(src)) copy(path.join(src, f), path.join(dst, f));
  } else fs.copyFileSync(src, dst);
}

function download(url, dst) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) return download(res.headers.location, dst).then(resolve, reject);
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode + ' em ' + url));
      const out = fs.createWriteStream(dst);
      res.pipe(out);
      out.on('finish', () => out.close(resolve));
    }).on('error', reject);
  });
}

(async () => {
  fs.rmSync(www, { recursive: true, force: true });
  fs.mkdirSync(www, { recursive: true });
  for (const item of ['index.html', 'manifest.json', 'css', 'js', 'assets', 'libs']) {
    const p = path.join(root, item);
    if (fs.existsSync(p)) copy(p, path.join(www, item));
  }
  fs.mkdirSync(path.join(www, 'libs'), { recursive: true });
  const cfg = path.join(www, 'assets', 'config.js');
  fs.writeFileSync(cfg, fs.readFileSync(cfg, 'utf8').replace('localBabylon: false', 'localBabylon: true'));
  const local = path.join(root, 'libs', 'babylon.js');
  if (!fs.existsSync(local)) {
    console.log('Baixando Babylon.js...');
    await download(BABYLON_URL, path.join(www, 'libs', 'babylon.js'));
  }
  // o carregador GLB é obrigatório (as jogadoras usam o modelo 3D assets/models/jogadora/jogadora.glb, v9.0)
  const ldst = path.join(www, 'libs', 'babylonjs.loaders.min.js');
  if (!fs.existsSync(ldst)) {
    console.log('Baixando o carregador GLB...');
    await download(LOADERS_URL, ldst);
  }
  if (!fs.existsSync(ldst) || fs.statSync(ldst).size < 50000) throw new Error('carregador GLB (babylonjs.loaders) não foi baixado');
  // a pasta www não precisa do banco masculino antigo (cópia de segurança fora do APK)
  fs.rmSync(path.join(www, 'js', 'data', 'world-real.js'), { force: true });
  console.log('Pronto: pasta www/ criada. Próximo passo: npx cap sync android');
})().catch((e) => { console.error('Erro:', e.message); process.exit(1); });
