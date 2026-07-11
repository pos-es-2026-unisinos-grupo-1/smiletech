// Geração de PIX FICTÍCIO (demonstração) para cobranças pagas via Pix.
//
// O "Pix copia e cola" segue o padrão EMV® MPM (BR Code) do Banco Central:
// uma sequência de campos "ID + tamanho + valor", terminada por um CRC16 de
// verificação. O código gerado aqui é ESTRUTURALMENTE VÁLIDO (inclusive o
// CRC16), mas usa uma chave Pix fictícia — serve para demonstrar o fluxo.

import type { Invoice } from './data';

export const PIX_MERCHANT = {
  key: 'financeiro@smiletech.com.br', // chave Pix fictícia (tipo e-mail)
  name: 'SMILETECH CLINICA',
  city: 'SAO PAULO',
};

// Monta um campo EMV: id (2) + tamanho (2, com zero à esquerda) + valor.
function emv(id: string, value: string): string {
  return id + String(value.length).padStart(2, '0') + value;
}

// CRC16/CCITT-FALSE (polinômio 0x1021, início 0xFFFF) — exigido pelo BR Code.
function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Só letras/números (o txid do Pix aceita no máximo 25 caracteres A-Z0-9).
function toTxid(text: string): string {
  const clean = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 25) || '***';
}

/**
 * Gera o "Pix copia e cola" (payload BR Code) de uma cobrança.
 */
export function buildPixPayload(invoice: Invoice): string {
  const amount = (invoice.amountCents / 100).toFixed(2);
  const txid = toTxid(invoice.id);

  // Campo 26: informações da conta do recebedor (GUI do Pix + chave).
  const merchantAccount =
    emv('00', 'br.gov.bcb.pix') + emv('01', PIX_MERCHANT.key);

  // Campo 62: dados adicionais (aqui, o identificador da transação).
  const additionalData = emv('05', txid);

  const payloadSemCrc =
    emv('00', '01') + // Payload Format Indicator
    emv('26', merchantAccount) + // Merchant Account Information (Pix)
    emv('52', '0000') + // Merchant Category Code
    emv('53', '986') + // Moeda: 986 = BRL
    emv('54', amount) + // Valor da transação
    emv('58', 'BR') + // País
    emv('59', PIX_MERCHANT.name) + // Nome do recebedor
    emv('60', PIX_MERCHANT.city) + // Cidade do recebedor
    emv('62', additionalData) + // Dados adicionais (txid)
    '6304'; // ID(63) + tamanho(04) do CRC, que entra no cálculo

  return payloadSemCrc + crc16(payloadSemCrc);
}

// ===== QR "code" visual (demonstração — não escaneável) =====

// Hash FNV-1a → semente de 32 bits para o gerador pseudoaleatório.
function seedFrom(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// PRNG determinístico: mesma cobrança → mesmo desenho.
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Desenha o "olho" (finder pattern) de 7x7 de um QR real.
function isFinderModule(lr: number, lc: number): boolean {
  const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
  const center = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
  return border || center;
}

/**
 * Matriz decorativa em estilo QR: três "olhos" nos cantos, trilhas de tempo e
 * o miolo preenchido de forma determinística a partir do payload. Tem cara de
 * QR de verdade, mas é apenas ilustrativo (não é escaneável).
 */
export function pixMatrix(payload: string, size = 25): boolean[][] {
  const rand = mulberry32(seedFrom(payload));
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false),
  );

  // Zonas reservadas (8x8) dos três olhos + separador branco.
  const inCorner = (r: number, c: number): 'TL' | 'TR' | 'BL' | null => {
    if (r < 8 && c < 8) return 'TL';
    if (r < 8 && c >= size - 8) return 'TR';
    if (r >= size - 8 && c < 8) return 'BL';
    return null;
  };

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const corner = inCorner(r, c);
      if (corner) {
        // desenha o olho 7x7 dentro da zona 8x8 (a 8ª linha/coluna é separador)
        const offR = corner === 'BL' ? size - 7 : 0;
        const offC = corner === 'TR' ? size - 7 : 0;
        const lr = r - offR;
        const lc = c - offC;
        if (lr >= 0 && lr <= 6 && lc >= 0 && lc <= 6) {
          grid[r][c] = isFinderModule(lr, lc);
        }
        continue;
      }
      // trilhas de tempo (linha/coluna 6), como num QR real
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      // miolo: preenchimento pseudoaleatório (~48% preto)
      grid[r][c] = rand() < 0.48;
    }
  }

  return grid;
}
