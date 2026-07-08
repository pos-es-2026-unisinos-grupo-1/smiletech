import { useMemo, useState } from 'react';
import { X, Printer, Copy, Check, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCents, type Invoice } from './data';
import { buildPixPayload, pixMatrix, PIX_MERCHANT } from './pix';

interface PixModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

// Desenha a matriz do QR (demonstração) como um SVG em preto e branco.
function QrImage({ payload }: { payload: string }) {
  const grid = useMemo(() => pixMatrix(payload), [payload]);
  const size = grid.length;
  const quiet = 3; // margem branca (quiet zone)
  const total = size + quiet * 2;
  const px = 6;

  return (
    <svg
      width={total * px}
      height={total * px}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      aria-label="QR Code Pix (demonstração)"
    >
      <rect width={total} height={total} fill="#fff" />
      {grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect key={`${r}-${c}`} x={c + quiet} y={r + quiet} width={1} height={1} fill="#000" />
          ) : null,
        ),
      )}
    </svg>
  );
}

export function PixModal({ invoice, onClose }: PixModalProps) {
  const payload = useMemo(() => (invoice ? buildPixPayload(invoice) : ''), [invoice]);
  const [copied, setCopied] = useState(false);

  if (!invoice) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore: navegador sem clipboard */
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #pix-print-area, #pix-print-area * { visibility: visible !important; }
          #pix-print-area {
            position: absolute; left: 0; top: 0; width: 100%;
            box-shadow: none !important; border: none !important;
          }
          .pix-no-print { display: none !important; }
        }
      `}</style>

      <div className="w-full max-w-md my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Barra de ações (não sai na impressão) */}
        <div className="pix-no-print flex items-center justify-between mb-3 text-white">
          <div className="flex items-center gap-2">
            <QrCode size={18} />
            <span className="font-semibold">Pagamento via Pix</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/90 text-amber-950 font-semibold">
              Fictício · demonstração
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

        {/* Cartão do Pix */}
        <div
          id="pix-print-area"
          className="bg-white text-black rounded-lg shadow-xl overflow-hidden"
          style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        >
          <div className="p-6 flex flex-col items-center gap-4 text-[13px]">
            <div className="text-center">
              <p className="text-lg font-black tracking-tight">SmileTech · Pix</p>
              <p className="text-[11px] text-neutral-500">
                Aponte a câmera do app do banco para o QR Code
              </p>
            </div>

            <div className="p-3 border rounded-lg" style={{ borderColor: '#e5e5e5' }}>
              <QrImage payload={payload} />
            </div>

            <div className="w-full text-center">
              <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
                Valor
              </p>
              <p className="text-2xl font-black">{formatCents(invoice.amountCents)}</p>
            </div>

            <div className="w-full grid grid-cols-2 gap-2 text-[12px]">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                  Recebedor
                </p>
                <p className="font-medium">{PIX_MERCHANT.name}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-neutral-500 font-semibold">
                  Pagador
                </p>
                <p className="font-medium">{invoice.patientName}</p>
              </div>
            </div>

            {/* Pix copia e cola */}
            <div className="w-full">
              <p className="text-[10px] uppercase tracking-wider text-neutral-500 font-semibold mb-1">
                Pix copia e cola
              </p>
              <div className="flex items-stretch gap-2">
                <code className="flex-1 min-w-0 text-[10px] leading-tight break-all bg-neutral-100 rounded-md p-2 max-h-20 overflow-y-auto">
                  {payload}
                </code>
                <button
                  onClick={handleCopy}
                  className="pix-no-print shrink-0 px-3 rounded-md bg-[var(--st-primary,#0d9488)] text-white flex items-center gap-1 text-xs font-semibold"
                  style={{ backgroundColor: '#0d9488' }}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>
            </div>

            <p className="text-[10px] text-neutral-500 text-center pt-1">
              QR Code de demonstração — chave Pix fictícia, sem cobrança real. O
              código "copia e cola" segue o padrão EMV/BR Code do Banco Central.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
