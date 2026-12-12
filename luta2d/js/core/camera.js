/* Câmera 2D: segue os lutadores, aplica zoom cinematográfico, tremor e câmera lenta. */
(function () {
  const U = G.util;
  class Camera {
    constructor() { this.reset(); }
    reset() {
      this.x = G.LARGURA_ARENA / 2; this.y = G.ALTURA / 2; this.zoom = 1;
      this.alvoX = this.x; this.alvoY = this.y; this.alvoZoom = 1;
      this.tremor = 0; this.tx = 0; this.ty = 0; this.foco = null; this.rot = 0; this.alvoRot = 0;
      this.largVisao = 512;
    }
    tremer(f) { if (G.config.tremor) this.tremor = Math.max(this.tremor, f); }
    focar(x, y, zoom, rot) { this.foco = { x, y, zoom, rot: rot || 0 }; }
    soltar() { this.foco = null; }
    atualizar(lutadores, largVisao) {
      this.largVisao = largVisao;
      if (this.foco) {
        this.alvoX = this.foco.x; this.alvoY = this.foco.y; this.alvoZoom = this.foco.zoom; this.alvoRot = this.foco.rot;
      } else {
        const [a, b] = lutadores;
        const mx = (a.x + b.x) / 2;
        const dist = Math.abs(a.x - b.x);
        const altoMin = Math.min(a.y, b.y);
        // aproxima quando estão perto, afasta quando longe
        this.alvoZoom = U.clamp((largVisao * 0.92) / (dist + 190), 1, 1.28);
        this.alvoX = mx;
        this.alvoY = G.ALTURA / 2 - Math.max(0, (G.CHAO - altoMin) - 110) * 0.5 + (this.alvoZoom - 1) * 70;
        this.alvoRot = 0;
      }
      const k = this.foco ? 0.14 : 0.1;
      this.zoom = U.lerp(this.zoom, this.alvoZoom, k);
      this.x = U.lerp(this.x, this.alvoX, k * 1.4);
      this.y = U.lerp(this.y, this.alvoY, k);
      this.rot = U.lerp(this.rot, this.alvoRot, 0.1);
      // limita às bordas da arena
      const meiaL = largVisao / 2 / this.zoom, meiaA = G.ALTURA / 2 / this.zoom;
      this.x = U.clamp(this.x, meiaL, G.LARGURA_ARENA - meiaL);
      this.y = U.clamp(this.y, meiaA - 40, G.ALTURA - meiaA + 8);
      if (this.tremor > 0.1) {
        this.tx = U.rand(-1, 1) * this.tremor; this.ty = U.rand(-1, 1) * this.tremor; this.tremor *= 0.86;
      } else { this.tremor = 0; this.tx = this.ty = 0; }
    }
    aplicar(ctx, escalaTela, largVisao) {
      ctx.translate(largVisao / 2 * escalaTela, G.ALTURA / 2 * escalaTela);
      ctx.scale(escalaTela * this.zoom, escalaTela * this.zoom);
      if (this.rot) ctx.rotate(this.rot);
      ctx.translate(-this.x + this.tx, -this.y + this.ty);
    }
    limitesVisao() {
      const meiaL = this.largVisao / 2 / this.zoom;
      return { esq: this.x - meiaL, dir: this.x + meiaL };
    }
  }
  G.Camera = Camera;
})();
