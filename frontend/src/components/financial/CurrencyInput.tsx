import { useState } from 'react';

interface CurrencyInputProps {
  valueCents: number;
  onChangeCents: (cents: number) => void;
  className?: string;
  style?: React.CSSProperties;
  required?: boolean;
}

/**
 * Campo de valor em reais com máscara ao vivo, no padrão dos sistemas financeiros:
 * o campo já mostra "0,00"; dígitos preenchem a parte inteira (5 -> 5,00, 4 -> 54,00);
 * a vírgula muda para a edição dos centavos (54, depois 3 -> 54,30).
 */
export function CurrencyInput({
  valueCents,
  onChangeCents,
  className,
  style,
  required,
}: CurrencyInputProps) {
  // Inicializa a partir do valor recebido (útil na edição: já mostra o valor
  // atual). Roda só na montagem; a digitação passa a controlar os dígitos.
  const [intDigits, setIntDigits] = useState(() =>
    valueCents > 0 ? String(Math.floor(valueCents / 100)) : '',
  );
  const [decDigits, setDecDigits] = useState(() =>
    valueCents > 0 ? String(valueCents % 100).padStart(2, '0') : '',
  );
  const [decMode, setDecMode] = useState(false);

  const intView = intDigits.replace(/^0+(?=\d)/, '') || '0';
  const decView = decDigits.padEnd(2, '0').slice(0, 2);
  const display = `${intView},${decView}`;

  const emit = (nextInt: string, nextDec: string) => {
    const reais = parseInt(nextInt || '0', 10);
    const centavos = parseInt(nextDec.padEnd(2, '0').slice(0, 2) || '0', 10);
    const cents = reais * 100 + centavos;
    if (cents !== valueCents) onChangeCents(cents);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // deixa passar atalhos (copiar/colar/selecionar) e navegação
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const navKeys = ['Tab', 'Enter', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (navKeys.includes(e.key)) return;

    e.preventDefault();

    if (e.key === 'Backspace') {
      if (decMode) {
        if (decDigits.length > 0) {
          const next = decDigits.slice(0, -1);
          setDecDigits(next);
          emit(intDigits, next);
        } else {
          setDecMode(false);
          emit(intDigits, '');
        }
      } else {
        const next = intDigits.length > 1 ? intDigits.slice(0, -1) : '';
        setIntDigits(next);
        emit(next, decDigits);
      }
      return;
    }

    if (e.key === ',' || e.key === '.') {
      setDecMode(true);
      return;
    }

    if (e.key >= '0' && e.key <= '9') {
      if (decMode) {
        if (decDigits.length < 2) {
          const next = decDigits + e.key;
          setDecDigits(next);
          emit(intDigits, next);
        }
      } else if (intDigits.length < 9) {
        const next = intDigits === '' || intDigits === '0' ? e.key : intDigits + e.key;
        setIntDigits(next);
        emit(next, decDigits);
      }
    }
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      required={required}
      value={display}
      onChange={() => {}}
      onKeyDown={handleKeyDown}
      className={className}
      style={style}
    />
  );
}
