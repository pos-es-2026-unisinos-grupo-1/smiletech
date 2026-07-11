import { useMemo } from 'react';
import { X, Printer, Barcode as BarcodeIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCents, formatDate, type Invoice } from './data';
import { generateBoleto, barcodeToBars } from './boleto';

interface BoletoModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

// Desenha o código de barras (Interleaved 2 of 5) como barras pretas/brancas.
function Barcode({ code }: { code: string }) {
  const bars = useMemo(() => barcodeToBars(code), [code]);
  return (
    <div className="flex items-end h-14" aria-label="Código de barras do boleto">
      {bars.map((bar, i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            height: '100%',
            width: bar.wide ? 3 : 1,
            backgroundColor: bar.black ? '#000' : 'transparent',
          }}
        />
      ))}
    </div>
  );
}

export function BoletoModal({ invoice, onClose }: BoletoModalProps) {
  const boleto = useMemo(() => (invoice ? generateBoleto(invoice) : null), [invoice]);

  if (!invoice || !boleto) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      {/* Regras de impressão: ao imprimir, some tudo menos o boleto. */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #boleto-print-area, #boleto-print-area * { visibility: visible !important; }
          #boleto-print-area {
            position: absolute; left: 0; top: 0; width: 100%;
            box-shadow: none !important; border: none !important;
          }
          .boleto-no-print { display: none !important; }
        }
      `}</style>

      <div className="w-full max-w-2xl my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Barra de ações (não sai na impressão) */}
        <div className="boleto-no-print flex items-center justify-between mb-3 text-white">
          <div className="flex items-center gap-2">
            <BarcodeIcon size={18} />
            <span className="font-semibold">Boleto de cobrança</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/90 text-amber-950 font-semibold">
              Não registrado · demonstração
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="teal" className="h-9 text-sm" onClick={() => window.print()}>
              <Printer size={15} className="mr-1.5" />
              Imprimir
            </Button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-white/10 transition-colors"
              aria-label="Fechar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Folha do boleto */}
        <div
          id="boleto-print-area"
          className="bg-white text-black rounded-lg shadow-xl overflow-hidden"
          style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
          <div className="p-6 space-y-3 text-[13px]">
            {/* Cabeçalho: banco + linha digitável */}
            <div className="flex items-end gap-4 border-b-2 border-black pb-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black tracking-tight">SmileTech</span>
                <span className="text-lg font-black border-l-2 border-r-2 border-black px-2">
                  {boleto.bank.code}-9
                </span>
              </div>
              <div className="flex-1 text-right font-mono font-bold text-[15px] tracking-tight">
                {boleto.digitableLine}
              </div>
            </div>

            {/* Beneficiário */}
            <Row label="Beneficiário">
              {boleto.beneficiary.name} &nbsp;·&nbsp; CNPJ {boleto.beneficiary.cnpj}
            </Row>

            <div className="grid grid-cols-4 gap-x-4">
              <Cell label="Agência / Código" span={1}>
                {boleto.bank.agency} / {boleto.bank.account}
              </Cell>
              <Cell label="Carteira" span={1}>
                {boleto.bank.wallet}
              </Cell>
              <Cell label="Nosso número" span={1}>
                {boleto.ourNumber}
              </Cell>
              <Cell label="Nº documento" span={1}>
                {boleto.documentNumber}
              </Cell>
            </div>

            <div className="grid grid-cols-4 gap-x-4">
              <Cell label="Vencimento" span={2}>
                <span className="font-bold">{formatDate(boleto.dueDate)}</span>
              </Cell>
              <Cell label="Valor do documento" span={2}>
                <span className="font-bold text-[15px]">{formatCents(boleto.amountCents)}</span>
              </Cell>
            </div>

            {/* Pagador */}
            <Row label="Pagador">{boleto.payerName}</Row>

            {/* Descrição / instruções */}
            <Row label="Instruções / Descrição">
              {boleto.description || 'Serviços odontológicos'} — pagamento à clínica SmileTech.
            </Row>

            <p className="text-[10px] text-neutral-500 pt-1">
              Documento de demonstração — boleto NÃO registrado, sem valor de cobrança em
              instituição financeira. Banco, agência e conta fictícios.
            </p>

            {/* Código de barras */}
            <div className="pt-3 border-t border-dashed border-neutral-400 flex flex-col gap-1">
              <Barcode code={boleto.barcode} />
              <span className="font-mono text-[10px] text-neutral-500 tracking-widest">
                {boleto.barcode}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-wider text-neutral-500 font-semibold">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Cell({
  label,
  children,
  span,
}: {
  label: string;
  children: React.ReactNode;
  span: number;
}) {
  return (
    <div style={{ gridColumn: `span ${span} / span ${span}` }}>
      <div className="text-[9px] uppercase tracking-wider text-neutral-500 font-semibold">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}
