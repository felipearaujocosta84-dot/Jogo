/* Multiplayer local na mesma Wi-Fi (sem internet).
   Transporte: no APK, sockets TCP nativos (android/src/.../Rede.java, via window.LaminasApp);
   no navegador, BroadcastChannel entre abas (para testar no PC).
   Luta: "lockstep" — cada aparelho envia só os botões apertados em cada quadro (com 3 quadros de atraso);
   os dois simulam a mesma luta com as mesmas entradas e conferem um resumo do estado a cada segundo. */
(function () {
  const U = G.util;
  const PORTA = 47777;
  const ATRASO = 3;                 // quadros de atraso de entrada (≈ 50 ms)
  const BITS = ['esquerda', 'direita', 'cima', 'baixo', 'atq', 'arma', 'esp', 'sup', 'def', 'desv', 'correr'];
  const VERSAO = 1;

  const R = G.rede = {
    PORTA, ATRASO, VERSAO,
    papel: null,          // 'host' | 'cliente'
    conectado: false,
    codigo: '', ip: '',
    aoEvento: null,       // (tipo, dado) => void — definido pelo lobby
    partida: null,
    ultimoRecebido: 0,
    desincronias: 0
  };

  const temNativo = () => !!(window.LaminasApp && window.LaminasApp.redeCriarSala);
  R.temNativo = temNativo;

  /* ---------- código da sala <-> IP ---------- */
  // 192.168.1.37 -> "293" (3º e 4º números do IP: 1*256 + 37). O cliente completa com o início do próprio IP.
  R.codigoDeIp = function (ip) {
    const p = String(ip).split('.').map(Number);
    if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return '';
    return String(p[2] * 256 + p[3]);
  };
  R.ipDeCodigo = function (txt, meuIp) {
    txt = String(txt || '').trim().replace(/,/g, '.').replace(/\s+/g, '');
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(txt)) return txt;               // IP completo
    const m = String(meuIp || '').split('.');
    if (m.length !== 4) return '';
    if (/^\d{1,3}\.\d{1,3}$/.test(txt)) return m[0] + '.' + m[1] + '.' + txt; // "1.37"
    if (/^\d{1,5}$/.test(txt)) {
      const n = Number(txt);
      if (n > 65535) return '';
      return m[0] + '.' + m[1] + '.' + Math.floor(n / 256) + '.' + (n % 256);
    }
    return '';
  };

  /* ---------- transporte ---------- */
  let canal = null, esperaBemvindo = null;
  function emitir(tipo, dado) { if (R.aoEvento) { try { R.aoEvento(tipo, dado); } catch (e) { console.error(e); } } }

  // chamado pelo Java (Rede.java) e pelo canal do navegador
  R.nativo = function (tipo, dado) {
    if (tipo === 'sala') {
      const ip = String(dado).split(':')[0];
      R.ip = ip; R.codigo = R.codigoDeIp(ip);
      emitir('sala', { ip, codigo: R.codigo });
    } else if (tipo === 'conectado') {
      R.conectado = true; R.ultimoRecebido = Date.now();
      emitir('conectado', dado);
    } else if (tipo === 'msg') {
      R.ultimoRecebido = Date.now();
      let m; try { m = JSON.parse(dado); } catch (e) { return; }
      receber(m);
    } else if (tipo === 'erro') {
      emitir('erro', dado);
    } else if (tipo === 'desconectado') {
      const estava = R.conectado;
      R.conectado = false;
      if (estava) emitir('desconectado', dado || 'A conexão com o outro aparelho caiu.');
    }
  };

  R.criarSala = function () {
    R.fechar(true);
    R.papel = 'host';
    if (temNativo()) {
      if (!window.LaminasApp.redeCriarSala(PORTA)) R.papel = null;
      return;
    }
    // navegador: sala identificada por um código de 4 dígitos, entre abas do mesmo navegador
    if (typeof BroadcastChannel === 'undefined') { emitir('erro', 'Este navegador não permite salas locais.'); return; }
    R.codigo = String(1000 + Math.floor(Math.random() * 9000)); R.ip = 'navegador';
    canal = new BroadcastChannel('laminas-sala-' + R.codigo);
    canal.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === '__ola') {
        if (R.conectado) return;
        canal.postMessage(JSON.stringify({ t: '__bemvindo' }));
        R.nativo('conectado', 'outra aba');
      } else if (m.t === '__tchau') R.nativo('desconectado', 'O outro jogador saiu da sala.');
      else R.nativo('msg', e.data);
    };
    setTimeout(() => emitir('sala', { ip: R.ip, codigo: R.codigo }), 0);
  };

  R.entrar = function (texto) {
    R.fechar(true);
    R.papel = 'cliente';
    if (temNativo()) {
      const meu = window.LaminasApp.redeIp();
      const ip = R.ipDeCodigo(texto, meu);
      if (!ip) {
        emitir('erro', meu ? 'Código inválido. Digite o código (ex.: 293) ou o IP completo da sala.' : 'Conecte este aparelho a uma rede Wi-Fi primeiro.');
        R.papel = null; return;
      }
      emitir('procurando', ip);
      window.LaminasApp.redeEntrar(ip, PORTA);
      return;
    }
    const cod = String(texto || '').trim();
    if (!/^\d{4}$/.test(cod) || typeof BroadcastChannel === 'undefined') { emitir('erro', 'Código inválido (no navegador use o código de 4 dígitos da outra aba).'); R.papel = null; return; }
    canal = new BroadcastChannel('laminas-sala-' + cod);
    R.codigo = cod;
    canal.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === '__bemvindo') { clearTimeout(esperaBemvindo); if (!R.conectado) R.nativo('conectado', 'outra aba'); } else if (m.t === '__tchau') R.nativo('desconectado', 'O outro jogador saiu da sala.');
      else if (m.t !== '__ola') R.nativo('msg', e.data);
    };
    emitir('procurando', 'sala ' + cod);
    canal.postMessage(JSON.stringify({ t: '__ola' }));
    esperaBemvindo = setTimeout(() => { if (!R.conectado) { emitir('erro', 'Nenhuma sala com o código ' + cod + '.'); R.fechar(true); } }, 3000);
  };

  R.enviar = function (m) {
    const s = JSON.stringify(m);
    if (temNativo()) window.LaminasApp.redeEnviar(s);
    else if (canal) canal.postMessage(s);
  };

  R.fechar = function (silencioso) {
    if (R.conectado && !silencioso) R.enviar({ t: 'tchau' });
    R.conectado = false; R.partida = null; G.entrada.emRede = false; G.entrada.jogadorRede = null;
    clearTimeout(esperaBemvindo);
    if (temNativo()) { try { window.LaminasApp.redeFechar(); } catch (e) { /* ignora */ } }
    if (canal) { try { canal.postMessage(JSON.stringify({ t: '__tchau' })); canal.close(); } catch (e) { /* ignora */ } canal = null; }
    if (!silencioso) R.papel = null;
  };

  // sinal de vida: detecta Wi-Fi caída mesmo sem o TCP perceber
  setInterval(() => {
    if (!R.conectado) return;
    R.enviar({ t: 'p' });
    const limite = G.pausado || document.hidden ? 30000 : 12000;
    if (Date.now() - R.ultimoRecebido > limite) {
      R.fechar(true);
      emitir('desconectado', 'O outro aparelho parou de responder.');
    }
  }, 1000);

  function receber(m) {
    if (m.t === 'p') return;
    if (m.t === 'tchau') { R.conectado = false; R.fechar(true); emitir('desconectado', 'O outro jogador saiu da sala.'); return; }
    const P = R.partida;
    if (m.t === 'q') { if (P) P.ent[1 - P.eu].set(m.f, m.b); return; }
    if (m.t === 'h') { if (P) conferir(P, m); return; }
    if (m.t === 'pausa') { if (P) P.rivalPausou = !!m.v; return; }
    emitir('msg', m);
  }

  /* ---------- luta sincronizada (lockstep) ---------- */
  function codificar(s) { let b = 0; BITS.forEach((a, i) => { if (s[a]) b |= 1 << i; }); return b; }
  function decodificar(b) { const s = {}; BITS.forEach((a, i) => { if (b & (1 << i)) s[a] = true; }); return s; }

  // eu: 0 (host = Jogador 1, à esquerda) ou 1 (cliente = Jogador 2)
  R.novaPartida = function (eu) {
    const P = { eu, ctrls: [new G.entrada.Controle(0), new G.entrada.Controle(1)], ent: [new Map(), new Map()],
      prox: ATRASO, sim: 0, espera: 0, hashes: new Map(), pendentes: new Map(), rivalPausou: false };
    for (let f = 0; f < ATRASO; f++) { P.ent[0].set(f, 0); P.ent[1].set(f, 0); }
    R.partida = P; R.desincronias = 0;
    G.entrada.emRede = true; G.entrada.jogadorRede = eu;
    return P;
  };
  R.encerrarPartida = function () {
    R.partida = null; G.entrada.emRede = false; G.entrada.jogadorRede = null;
  };

  function resumo(b) {
    const v = [b.round, b.tempo === Infinity ? -1 : b.tempo, b.estado];
    b.lutadores.forEach((l) => v.push(Math.round(l.x * 100), Math.round(l.y * 100), Math.round(l.vida * 10), Math.round(l.ki * 10), l.vitorias, l.estado, l.lado));
    const s = v.join('|');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function foto(b) {
    return { r: b.round, t: b.tempo === Infinity ? -1 : b.tempo,
      l: b.lutadores.map((l) => [l.x, l.y, l.vx, l.vy, l.vida, l.ki, l.vitorias]) };
  }
  function aplicarFoto(b, f) {
    b.round = f.r; if (f.t >= 0) b.tempo = f.t;
    b.lutadores.forEach((l, i) => { [l.x, l.y, l.vx, l.vy, l.vida, l.ki, l.vitorias] = f.l[i]; });
  }
  // o cliente confere o resumo do host; se divergir, adota os valores principais do host
  function conferir(P, m) {
    const meu = P.hashes.get(m.f);
    if (meu === undefined) { P.pendentes.set(m.f, m); return; }
    P.hashes.delete(m.f);
    if (meu !== m.h && G.batalha && G.batalha.rede) { R.desincronias++; aplicarFoto(G.batalha, m.s); }
  }

  // um quadro da luta pela rede; devolve true se a simulação avançou
  R.passoRede = function (b) {
    const P = R.partida;
    if (!P) return false;
    if (!R.conectado) return false;
    // 1) amostra e envia a minha entrada (para daqui a ATRASO quadros)
    if (P.prox <= P.sim + ATRASO) {
      const s = G.entrada.amostrarLocal();
      if (s.pausa) { G.menus.pausar(); return false; }
      const bits = codificar(s);
      P.ent[P.eu].set(P.prox, bits);
      R.enviar({ t: 'q', f: P.prox, b: bits });
      P.prox++;
    }
    // 2) só avança quando tem as entradas dos dois jogadores para este quadro
    const a = P.ent[0].get(P.sim), c = P.ent[1].get(P.sim);
    if (a === undefined || c === undefined) { P.espera++; return false; }
    P.espera = 0;
    P.ctrls[0].atualizar([decodificar(a)]);
    P.ctrls[1].atualizar([decodificar(c)]);
    P.ent[0].delete(P.sim); P.ent[1].delete(P.sim);
    P.sim++;
    b.passo();
    if (R.partida !== P) return true;
    if (P.sim % 60 === 0) {
      const h = resumo(b);
      if (P.eu === 0) R.enviar({ t: 'h', f: P.sim, h, s: foto(b) });
      else {
        P.hashes.set(P.sim, h);
        const pend = P.pendentes.get(P.sim);
        if (pend) { P.pendentes.delete(P.sim); conferir(P, pend); }
        if (P.hashes.size > 20) P.hashes.delete(P.hashes.keys().next().value);
      }
    }
    return true;
  };

  R.avisarPausa = function (pausado) { if (R.partida && R.conectado) R.enviar({ t: 'pausa', v: pausado }); };

  // aviso na tela quando a luta fica esperando o outro aparelho
  R.desenharAviso = function (ctx, tela) {
    const P = R.partida;
    if (!P || (P.espera < 20 && !P.rivalPausou)) return;
    const txt = P.rivalPausou ? 'O OPONENTE PAUSOU' : 'AGUARDANDO O OUTRO APARELHO...';
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = ctx.canvas.width, H = ctx.canvas.height, f = Math.round(H / 22);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, H * 0.42, W, f * 2.4);
    ctx.font = 'bold ' + f + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe0a0'; ctx.fillText(txt, W / 2, H * 0.42 + f * 1.2);
    ctx.restore();
  };
})();
