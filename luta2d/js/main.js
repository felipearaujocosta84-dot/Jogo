/* Ponto de entrada: tela, laço principal com passo fixo de 60 Hz, fundo animado dos menus e carregamento. */
(function () {
  const canvas = document.getElementById('tela-jogo');
  const ctx = canvas.getContext('2d', { alpha: false });
  const tela = G.tela = { canvas, ctx, escala: 1, largVisao: 512 };

  function redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, G.config.qualidade === 'baixa' ? 1 : 2);
    const w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    tela.escala = canvas.height / G.ALTURA;
    tela.largVisao = Math.min(canvas.width / tela.escala, 720);
    // se a tela for larga demais, aumenta a escala para não mostrar além da arena
    if (canvas.width / tela.escala > 720) { tela.escala = canvas.width / 720; tela.largVisao = 720; }
    ctx.imageSmoothingEnabled = false;
    if (G.toque && G.toque.ativo && G.batalha) G.toque.mostrar(true, G.batalha.ias.length === 0 && !G.batalha.rede);
  }
  window.addEventListener('resize', redimensionar);
  window.addEventListener('orientationchange', () => setTimeout(redimensionar, 200));
  redimensionar();

  G.telaCheia = function () {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      (el.requestFullscreen || el.webkitRequestFullscreen || (() => Promise.reject())).call(el).then(() => {
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    } else if (document.exitFullscreen) document.exitFullscreen();
  };

  // no celular, entra em tela cheia (paisagem) no primeiro toque
  if (G.ehToque) {
    const tc = () => { if (!document.fullscreenElement) G.telaCheia(); window.removeEventListener('pointerup', tc); };
    window.addEventListener('pointerup', tc);
  }

  // impede gestos do navegador (zoom, rolagem, menu de contexto)
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (!e.target.closest('.config-lista, .comandos-conteudo')) e.preventDefault(); }, { passive: false });

  // pausa automática ao trocar de aplicativo
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (G.batalha && !G.pausado) G.menus.pausar(); G.audio.pausar(true); }
    else if (!G.pausado) G.audio.pausar(false);
  });

  /* Fundo dos menus: arena com câmera passeando lentamente */
  const camMenu = new G.Camera();
  let climaMenu = null, arenaMenu = null, tMenu = 0;
  /* Fundo da tela de título: escuridão com nuvens de fumaça vermelha e brasas */
  const brasas = [];
  function desenharTitulo() {
    tMenu++;
    const W = canvas.width, H = canvas.height, t = tMenu;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#070306'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const nuvens = [[0.72, 0.42, 0.5], [0.9, 0.2, 0.42], [0.62, 0.85, 0.55], [0.98, 0.75, 0.45], [0.5, 0.15, 0.32], [0.82, 0.58, 0.4]];
    nuvens.forEach(([cx, cy, r], i) => {
      const x = (cx + Math.sin(t * 0.004 + i * 1.7) * 0.03) * W, y = (cy + Math.cos(t * 0.003 + i) * 0.03) * H;
      const raio = r * H * (1 + 0.06 * Math.sin(t * 0.006 + i * 2.3));
      const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
      g.addColorStop(0, 'rgba(150,18,34,0.42)'); g.addColorStop(0.55, 'rgba(96,10,24,0.22)'); g.addColorStop(1, 'rgba(40,0,10,0)');
      ctx.fillStyle = g; ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
    });
    // brasas subindo
    if (brasas.length < 40 && Math.random() < 0.4) brasas.push({ x: (0.35 + Math.random() * 0.65) * W, y: H + 10, v: (0.4 + Math.random()) * H / 500, f: Math.random() * 6, r: (1 + Math.random() * 2) * H / 500 });
    for (let i = brasas.length - 1; i >= 0; i--) {
      const b = brasas[i]; b.y -= b.v; b.f += 0.03; b.x += Math.sin(b.f) * H / 1500;
      if (b.y < -10) { brasas.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(255,' + (90 + 60 * Math.sin(b.f * 3)) + ',60,' + Math.min(1, b.y / H + 0.2) + ')';
      ctx.fillRect(b.x, b.y, b.r, b.r);
    }
    ctx.globalCompositeOperation = 'source-over';
    // escurece o lado esquerdo, onde ficam o logo e o menu
    const v = ctx.createLinearGradient(0, 0, W * 0.6, 0);
    v.addColorStop(0, 'rgba(5,2,4,0.85)'); v.addColorStop(1, 'rgba(5,2,4,0)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  function desenharMenu() {
    if (G.menus.tela === 'titulo') { desenharTitulo(); return; }
    const f = G.fundoMenu;
    if (arenaMenu !== f.arena) { arenaMenu = f.arena; climaMenu = new G.cenarios.Clima(G.cenarios.obter(f.arena).clima); }
    tMenu++;
    camMenu.largVisao = tela.largVisao;
    camMenu.zoom = 1.05;
    camMenu.x = G.LARGURA_ARENA / 2 + Math.sin(tMenu * 0.002) * 150;
    camMenu.y = G.ALTURA / 2 - 10;
    climaMenu.atualizar(camMenu);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    camMenu.aplicar(ctx, tela.escala, tela.largVisao);
    const cen = G.cenarios.obter(f.arena);
    G.cenarios.desenharFundo(ctx, cen, camMenu, tMenu);
    G.cenarios.desenharFrente(ctx, cen, climaMenu, camMenu);
    ctx.restore();
  }

  /* Laço principal com acumulador (lógica sempre a 60 Hz, desenho na taxa da tela) */
  let ultimo = performance.now(), acumulado = 0, contFps = 0, tFps = ultimo;
  function laco(agora) {
    requestAnimationFrame(laco);
    let dt = (agora - ultimo) / 1000; ultimo = agora;
    if (dt > 0.25) dt = 0.25;
    contFps++;
    if (agora - tFps > 1000) { if (G.batalha) G.batalha.fps = contFps; contFps = 0; tFps = agora; }
    const b = G.batalha;
    if (b) {
      if (!G.pausado) {
        acumulado += dt;
        let passos = 0;
        while (acumulado >= G.DT && passos < 5) { if (b.rede) G.rede.passoRede(b); else b.passo(); acumulado -= G.DT; passos++; if (G.batalha !== b) break; }
        if (passos >= 5) acumulado = 0;
      }
      if (G.batalha === b) { b.desenhar(ctx, tela); G.toque.atualizarEstado(b); if (b.rede) G.rede.desenharAviso(ctx, tela); }
    } else {
      acumulado = 0;
      desenharMenu();
    }
  }

  async function iniciar() {
    const barra = document.getElementById('carga-progresso');
    try {
      await G.sprites.carregar((p) => { barra.style.width = Math.round(p * 100) + '%'; });
    } catch (e) {
      document.getElementById('carga-texto').textContent = 'Erro ao carregar os sprites: ' + e.message;
      return;
    }
    document.getElementById('carga-texto').textContent = 'Forjando arenas...';
    await new Promise((r) => setTimeout(r, 30));
    await G.cenarios.carregarImagens();
    window.ARENAS.forEach((a) => G.cenarios.obter(a.id));
    G.menus.iniciar();
    requestAnimationFrame(laco);
  }
  iniciar();
})();
