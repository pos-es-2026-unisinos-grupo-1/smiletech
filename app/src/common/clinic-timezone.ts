export const DEFAULT_CLINIC_TIMEZONE = 'America/Sao_Paulo';

/**
 * Fixa o fuso do processo no fuso da clínica.
 *
 * Todo o projeto trata "hora local do processo" como "hora da clínica" (getHours, getDay,
 * new Date(ano, mês, dia, hora, minuto)). Por isso todo ponto de entrada (API, servidor MCP,
 * scripts de avaliação) chama esta função antes de qualquer cálculo com datas, mesmo que o
 * ambiente já traga TZ definido.
 */
export function applyClinicTimezone(env: NodeJS.ProcessEnv = process.env): string {
  const zone = (env.CLINIC_TIMEZONE ?? DEFAULT_CLINIC_TIMEZONE).trim();
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: zone });
  } catch {
    throw new Error(`CLINIC_TIMEZONE inválido: "${zone}". Use um nome como America/Sao_Paulo.`);
  }
  env.TZ = zone;
  return zone;
}
