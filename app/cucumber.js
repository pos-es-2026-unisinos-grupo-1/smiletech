/**
 * Cenários BDD do Agenda IA (features/ na raiz do repositório).
 * A lista "paths" cresce a cada issue: só entra o arquivo cuja funcionalidade já foi implementada.
 */
process.env.TS_NODE_PROJECT = 'tsconfig.json';
process.env.TS_NODE_TRANSPILE_ONLY = 'true';

module.exports = {
  default: {
    paths: [
      '../features/disponibilidade.feature',
      '../features/seguranca.feature',
      '../features/agendamento.feature',
      '../features/confirmacao.feature',
      '../features/cancelamento.feature',
      '../features/interpretacao.feature',
    ],
    requireModule: ['ts-node/register'],
    require: ['../features/support/**/*.ts', '../features/steps/**/*.ts'],
    format: ['progress', 'summary'],
    language: 'pt',
    strict: true,
  },
};
