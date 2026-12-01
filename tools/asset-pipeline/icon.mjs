import sharp from 'sharp';
const res = process.argv[2];
const svg = (size, fg) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
<defs><radialGradient id="g" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#5a3f8f"/><stop offset="1" stop-color="#14121f"/></radialGradient>
<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffefb0"/><stop offset="1" stop-color="#d9a13a"/></linearGradient></defs>
${fg ? '' : '<rect width="512" height="512" fill="url(#g)"/>'}
<g transform="${fg ? 'translate(256 256) scale(0.62) translate(-256 -256)' : ''}">
<circle cx="256" cy="150" r="46" fill="#ffefb0" opacity="0.9"/>
<path d="M256 120 L384 420 L322 420 L298 360 L214 360 L190 420 L128 420 Z M232 312 L280 312 L256 248 Z" fill="url(#a)" stroke="#6b4a12" stroke-width="10" stroke-linejoin="round"/>
<path d="M96 430 Q256 380 416 430" stroke="#7dd3fc" stroke-width="14" fill="none" stroke-linecap="round"/></g></svg>`);
const D = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
for (const [d, [s, f]] of Object.entries(D)) {
  const dir = `${res}/mipmap-${d}`;
  await sharp(svg(s, false)).png().toFile(`${dir}/ic_launcher.png`);
  const r = s / 2; await sharp(svg(s, false)).composite([{ input: Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`), blend: 'dest-in' }]).png().toFile(`${dir}/ic_launcher_round.png`);
  await sharp(svg(f, true)).png().toFile(`${dir}/ic_launcher_foreground.png`);
}
await sharp(svg(512, false)).png().toFile(`${res}/../../../../../assets/textures/icon-512.png`);
