// Geração de BOLETO FAKE (não registrado) — apenas demonstração.
//
// Um boleto bancário "de verdade" tem duas representações do mesmo dado:
//  - a LINHA DIGITÁVEL (47 dígitos) que a pessoa digita no app do banco;
//  - o CÓDIGO DE BARRAS (44 dígitos) que o caixa lê.
// Ambos seguem o padrão FEBRABAN. Aqui montamos os dois com dígitos
// verificadores calculados de verdade (módulo 10 e módulo 11), mas com um
// banco/agência/conta INVENTADOS — ou seja, é um boleto NÃO REGISTRADO,
// que não é cobrável em banco nenhum. Serve só para ilustrar o fluxo.

import type { Invoice } from './data';

// Banco fictício — código 999 não pertence a nenhuma instituição real.
export const FAKE_BANK = {
  code: '999',
  name: 'Banco SmileTech (Demonstração)',
  agency: '0001',
  account: '123456-7',
  wallet: '09', // "carteira"
};

// Beneficiário fictício (a clínica que emite a cobrança).
export const FAKE_BENEFICIARY = {
  name: 'SmileTech Clínica Odontológica LTDA',
  cnpj: '12.345.678/0001-90',
};

export interface Boleto {
  bank: typeof FAKE_BANK;
  beneficiary: typeof FAKE_BENEFICIARY;
  payerName: string;
  description: string;
  amountCents: number;
  dueDate: string; // YYYY-MM-DD
  documentNumber: string; // nº do documento
  ourNumber: string; // "nosso número"
  barcode: string; // 44 dígitos
  digitableLine: string; // 47 dígitos já formatados
}

// ===== Dígitos verificadores =====

// Módulo 10 (usado nos campos da linha digitável).
function mod10(block: string): number {
  let sum = 0;
  let weight = 2;
  for (let i = block.length - 1; i >= 0; i--) {
    let product = parseInt(block[i], 10) * weight;
    if (product > 9) product = Math.floor(product / 10) + (product % 10);
    sum += product;
    weight = weight === 2 ? 1 : 2;
  }
  const rest = sum % 10;
  return rest === 0 ? 0 : 10 - rest;
}

// Módulo 11 (usado no dígito verificador GERAL do código de barras).
function mod11(block: string): number {
  let sum = 0;
  let weight = 2;
  for (let i = block.length - 1; i >= 0; i--) {
    sum += parseInt(block[i], 10) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rest = sum % 11;
  const dv = 11 - rest;
  // Pela regra FEBRABAN, resultado 0, 10 ou 11 vira dígito 1.
  return dv === 0 || dv > 9 ? 1 : dv;
}

// Só os dígitos de um texto (para transformar id/UUID em "nosso número").
function onlyDigits(text: string): string {
  return text.replace(/\D/g, '');
}

// Fator de vencimento FEBRABAN: nº de dias desde a data-base.
// Desde 22/02/2025 o fator 1000 corresponde a essa data (reinício do ciclo).
function dueFactor(dueDate: string): string {
  const base = Date.UTC(2025, 1, 22); // 22/02/2025
  const [y, m, d] = dueDate.split('-').map(Number);
  const due = Date.UTC(y, m - 1, d);
  const days = Math.round((due - base) / 86_400_000);
  const factor = 1000 + days;
  const clamped = Math.max(0, Math.min(9999, factor));
  return String(clamped).padStart(4, '0');
}

// Monta a linha digitável (47 dígitos) a partir do código de barras (44).
function buildDigitableLine(barcode: string): string {
  const bankCurrency = barcode.slice(0, 4); // banco(3) + moeda(1)
  const free = barcode.slice(19); // campo livre (25 dígitos)

  // Campo 1: banco+moeda + 5 primeiros do campo livre + DV
  const f1 = bankCurrency + free.slice(0, 5);
  const c1 = f1 + mod10(f1);
  // Campo 2: 10 dígitos seguintes do campo livre + DV
  const f2 = free.slice(5, 15);
  const c2 = f2 + mod10(f2);
  // Campo 3: 10 últimos dígitos do campo livre + DV
  const f3 = free.slice(15, 25);
  const c3 = f3 + mod10(f3);
  // Campo 4: DV geral do código de barras
  const c4 = barcode[4];
  // Campo 5: fator de vencimento(4) + valor(10)
  const c5 = barcode.slice(5, 19);

  // Formatação com pontos e espaços, como aparece no boleto.
  const g = (s: string, a: number) => `${s.slice(0, a)}.${s.slice(a)}`;
  return `${g(c1, 5)} ${g(c2, 5)} ${g(c3, 5)} ${c4} ${c5}`;
}

/**
 * Gera um boleto fake determinístico a partir de uma cobrança.
 */
export function generateBoleto(invoice: Invoice): Boleto {
  const valor = String(invoice.amountCents).padStart(10, '0');
  const factor = dueFactor(invoice.dueDate);

  // "Nosso número": 11 dígitos derivados do id da cobrança.
  const ourNumber = (onlyDigits(invoice.id) + '00000000000').slice(0, 11);
  const documentNumber = (onlyDigits(invoice.id) + '000000').slice(0, 6);

  // Campo livre (25 dígitos), específico do "banco": agência + carteira +
  // nosso número + conta + zeros de preenchimento. Puramente ilustrativo.
  const freeField = (
    FAKE_BANK.agency +
    FAKE_BANK.wallet +
    ourNumber +
    onlyDigits(FAKE_BANK.account) +
    '0000000000'
  ).slice(0, 25);

  // Código de barras sem o DV geral (43 dígitos), para calcular o DV.
  const withoutDv =
    FAKE_BANK.code + '9' /* moeda Real */ + factor + valor + freeField;
  const dvGeral = mod11(withoutDv);

  // Insere o DV geral na 5ª posição → código de barras completo (44 dígitos).
  const barcode = withoutDv.slice(0, 4) + dvGeral + withoutDv.slice(4);

  return {
    bank: FAKE_BANK,
    beneficiary: FAKE_BENEFICIARY,
    payerName: invoice.patientName,
    description: invoice.description,
    amountCents: invoice.amountCents,
    dueDate: invoice.dueDate,
    documentNumber,
    ourNumber,
    barcode,
    digitableLine: buildDigitableLine(barcode),
  };
}

// ===== Código de barras visual (Interleaved 2 of 5 / padrão FEBRABAN) =====

// Cada dígito tem 5 barras; 0 = estreita, 1 = larga.
const ITF_PATTERNS: Record<string, string> = {
  '0': '00110',
  '1': '10001',
  '2': '01001',
  '3': '11000',
  '4': '00101',
  '5': '10100',
  '6': '01100',
  '7': '00011',
  '8': '10010',
  '9': '01010',
};

export interface BarModule {
  black: boolean;
  wide: boolean;
}

/**
 * Converte os 44 dígitos em uma lista de barras (preta/branca, larga/estreita)
 * seguindo o Interleaved 2 of 5: os dígitos vão intercalados — o 1º do par
 * define as barras pretas, o 2º define os espaços brancos.
 */
export function barcodeToBars(barcode: string): BarModule[] {
  const bars: BarModule[] = [];
  // Guarda inicial: barra-espaço-barra-espaço, todos estreitos.
  bars.push({ black: true, wide: false });
  bars.push({ black: false, wide: false });
  bars.push({ black: true, wide: false });
  bars.push({ black: false, wide: false });

  const digits = barcode.length % 2 === 0 ? barcode : '0' + barcode;
  for (let i = 0; i < digits.length; i += 2) {
    const black = ITF_PATTERNS[digits[i]];
    const white = ITF_PATTERNS[digits[i + 1]];
    for (let k = 0; k < 5; k++) {
      bars.push({ black: true, wide: black[k] === '1' });
      bars.push({ black: false, wide: white[k] === '1' });
    }
  }

  // Guarda final: barra larga, espaço estreito, barra estreita.
  bars.push({ black: true, wide: true });
  bars.push({ black: false, wide: false });
  bars.push({ black: true, wide: false });
  return bars;
}
