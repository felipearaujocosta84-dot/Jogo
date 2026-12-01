// Caixa de diálogo com nome, profissão, afinidade e opções grandes (fáceis de tocar).
export class DialogueUI {
  constructor(audio) { this.el = document.getElementById('dialogue'); this.audio = audio; }
  show(node) {
    const el = this.el; el.classList.remove('hidden');
    const hearts = Math.round(node.affinity / 20);
    el.innerHTML = `<div class="dlg-head"><b>${node.name}</b><span>${node.title}</span><span class="aff" title="Afinidade">${'❤'.repeat(hearts)}${'♡'.repeat(5 - hearts)}</span></div>
      <p class="dlg-text"></p><div class="dlg-opts"></div>`;
    el.querySelector('.dlg-text').textContent = node.text;
    const box = el.querySelector('.dlg-opts');
    for (const o of node.options) {
      const b = document.createElement('button'); b.className = 'dlg-opt ' + (o.cls || ''); b.textContent = o.label; b.disabled = !!o.disabled;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.audio?.play('ui'); o.action(); });
      box.appendChild(b);
    }
  }
  hide() { this.el.classList.add('hidden'); this.el.innerHTML = ''; }
  get open() { return !this.el.classList.contains('hidden'); }
}
