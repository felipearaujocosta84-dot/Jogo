import * as B from '../core/babylon.js';
import { bus } from '../core/EventBus.js';
import { ITEMS } from '../quests/Items.js';

// =================================================================================================
// Arma equipada visível na mão direita da protagonista (osso mixamorig:RightHand).
// Kit "anime-mecha-katana-kit": 4 katanas separadas em arquivos próprios (tools/asset-pipeline/katana_split.mjs).
// Encaixe ajustado testando as poses originais (parada, caminhada, corrida e o golpe Right_Uppercut_from_Guard):
// o cabo fica na mão e a lâmina sai do lado do polegar. Durante golpes, um rastro de luz acompanha a ponta.
// =================================================================================================
const GRIP_ROT = [0, -90, -90]; // graus
const GRIP_Y = 0.12;            // altura do ponto de empunhadura no modelo (m)
const BLADE_TIP = 1.0;          // comprimento até a ponta (m)

export class WeaponVisual {
  constructor(game) {
    this.game = game; this.current = null; this.meshes = []; this.holder = null; this.trail = null;
    bus.on('equip', () => this.refresh());
  }
  async refresh() {
    const g = this.game; const id = g.inventory.equip.weapon; const def = id && ITEMS[id];
    const want = def?.model ? id : null;
    if (want === this.current) return;
    this.clear(); this.current = want;
    if (!want || !g.player.rightHand) return;
    const token = (this.token = {});
    const model = await g.models.load(def.model);
    if (this.token !== token) return; // trocou de arma durante o carregamento
    const hand = g.player.rightHand;
    const holder = this.holder = new B.TransformNode('weaponHolder', g.scene); holder.parent = hand;
    // compensa a escala do osso (o glTF pode ter escala no esqueleto)
    hand.computeWorldMatrix(true); const sc = new B.Vector3(); hand.getWorldMatrix().decompose(sc);
    const k = 1 / Math.max(1e-4, Math.abs(sc.x));
    holder.scaling.setAll(k);
    holder.rotationQuaternion = B.Quaternion.FromEulerAngles(...GRIP_ROT.map((d) => d * Math.PI / 180));
    const cx = (model.min.x + model.max.x) / 2, cz = (model.min.z + model.max.z) / 2;
    for (const part of model.parts) {
      const m = part.clone(`weapon_${id}`, null, true); m.setEnabled(true); m.parent = holder;
      m.position.set(-cx, -GRIP_Y, -cz); m.isPickable = false; m.receiveShadows = false;
      g.shadowCasters?.add(m); this.meshes.push(m);
    }
    // rastro do golpe a partir da ponta da lâmina
    const tip = new B.TransformNode('weaponTip', g.scene); tip.parent = holder; tip.position.set(0, BLADE_TIP - GRIP_Y, 0); this.tip = tip;
    try {
      this.trail = new B.TrailMesh('weaponTrail', tip, g.scene, 0.05, 14, true);
      const tm = new B.StandardMaterial('trailMat', g.scene); tm.disableLighting = true; tm.alpha = 0.45; tm.backFaceCulling = false;
      tm.emissiveColor = def.burn ? new B.Color3(1, 0.45, 0.1) : new B.Color3(0.7, 0.9, 1);
      this.trail.material = tm; this.trail.isPickable = false; this.trail.setEnabled(false);
    } catch (e) { console.warn('Rastro indisponível', e); }
    bus.emit('toast', `${def.icon} ${def.name} na mão`);
  }
  clear() {
    this.token = null; this.meshes.forEach((m) => { this.game.shadowCasters?.remove(m); m.dispose(); }); this.meshes = [];
    this.trail?.material?.dispose(); this.trail?.dispose(); this.trail = null; this.tip?.dispose(); this.tip = null; this.holder?.dispose(); this.holder = null;
  }
  update() {
    if (!this.trail) return;
    const st = this.game.player.state; const swinging = st === 'attack' || st === 'special';
    if (swinging !== this.trail.isEnabled()) { this.trail.setEnabled(swinging); if (swinging) this.trail.reset?.(); }
  }
}
