/* FOOTBALL CAREER 3D - formações táticas
   Cada posição: [função, profundidade (-1 defesa ... 1 ataque), lado (-1 esquerda ... 1 direita)]
   O goleiro é sempre o primeiro. */
(function (FC) {
  'use strict';
  const B4 = [['LB', -0.78, -0.86], ['CB', -0.95, -0.3], ['CB', -0.95, 0.3], ['RB', -0.78, 0.86]];
  FC.FORMATIONS = {
    '4-4-2': [['GK', -1, 0], ...B4, ['LM', 0.05, -0.85], ['CM', -0.18, -0.3], ['CM', -0.18, 0.3], ['RM', 0.05, 0.85], ['ST', 0.85, -0.24], ['ST', 0.85, 0.24]],
    '4-3-3': [['GK', -1, 0], ...B4, ['DM', -0.45, 0], ['CM', -0.05, -0.42], ['CM', -0.05, 0.42], ['LW', 0.7, -0.8], ['ST', 0.95, 0], ['RW', 0.7, 0.8]],
    '4-2-3-1': [['GK', -1, 0], ...B4, ['DM', -0.45, -0.28], ['DM', -0.45, 0.28], ['LW', 0.4, -0.8], ['AM', 0.4, 0], ['RW', 0.4, 0.8], ['ST', 0.95, 0]],
    '4-1-4-1': [['GK', -1, 0], ...B4, ['DM', -0.5, 0], ['LM', 0.05, -0.85], ['CM', 0, -0.3], ['CM', 0, 0.3], ['RM', 0.05, 0.85], ['ST', 0.9, 0]],
    '3-5-2': [['GK', -1, 0], ['CB', -0.92, -0.52], ['CB', -1, 0], ['CB', -0.92, 0.52], ['LM', -0.05, -0.9], ['DM', -0.42, 0], ['CM', -0.05, -0.38], ['CM', -0.05, 0.38], ['RM', -0.05, 0.9], ['ST', 0.85, -0.24], ['ST', 0.85, 0.24]],
    '5-3-2': [['GK', -1, 0], ['LB', -0.68, -0.92], ['CB', -0.95, -0.48], ['CB', -1, 0], ['CB', -0.95, 0.48], ['RB', -0.68, 0.92], ['CM', -0.15, -0.4], ['DM', -0.32, 0], ['CM', -0.15, 0.4], ['ST', 0.8, -0.25], ['ST', 0.8, 0.25]]
  };

  // Posições individuais e seus grupos
  FC.POSITIONS = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LM', 'RM', 'LW', 'RW', 'ST'];
  FC.POS_NAMES = { GK: 'Goleira', CB: 'Zagueira', LB: 'Lateral esq.', RB: 'Lateral dir.', DM: 'Volante', CM: 'Meia central', AM: 'Meia ofensivo', LM: 'Meia esq.', RM: 'Meia dir.', LW: 'Ponta esq.', RW: 'Ponta dir.', ST: 'Centroavante' };
  FC.POS_SHORT = { GK: 'GOL', CB: 'ZAG', LB: 'LE', RB: 'LD', DM: 'VOL', CM: 'MC', AM: 'MEI', LM: 'ME', RM: 'MD', LW: 'PE', RW: 'PD', ST: 'ATA' };
  FC.POS_GROUP = { GK: 'GK', CB: 'DF', LB: 'DF', RB: 'DF', DM: 'MF', CM: 'MF', AM: 'MF', LM: 'MF', RM: 'MF', LW: 'FW', RW: 'FW', ST: 'FW' };

  // penalidade de overall ao jogar fora da posição (função -> posição do jogador -> penalidade)
  const FIT = {
    GK: { GK: 0 },
    CB: { CB: 0, DM: 4, LB: 5, RB: 5, CM: 9 },
    LB: { LB: 0, RB: 3, LM: 4, CB: 5, LW: 7, DM: 8 },
    RB: { RB: 0, LB: 3, RM: 4, CB: 5, RW: 7, DM: 8 },
    DM: { DM: 0, CM: 2, CB: 5, AM: 7 },
    CM: { CM: 0, DM: 2, AM: 2, LM: 5, RM: 5 },
    AM: { AM: 0, CM: 3, LW: 5, RW: 5, ST: 5, LM: 6, RM: 6 },
    LM: { LM: 0, LW: 1, RM: 4, CM: 4, LB: 6, AM: 5, RW: 5 },
    RM: { RM: 0, RW: 1, LM: 4, CM: 4, RB: 6, AM: 5, LW: 5 },
    LW: { LW: 0, LM: 1, RW: 3, ST: 5, AM: 5, RM: 5 },
    RW: { RW: 0, RM: 1, LW: 3, ST: 5, AM: 5, LM: 5 },
    ST: { ST: 0, AM: 5, LW: 5, RW: 5 }
  };
  FC.positionPenalty = function (role, pos) {
    const t = FIT[role];
    if (!t) return 15;
    if (t[pos] !== undefined) return t[pos];
    if (role === 'GK' || pos === 'GK') return 40;
    return 14;
  };
})(window.FC = window.FC || {});
