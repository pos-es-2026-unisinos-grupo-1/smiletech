/** Jest do Agenda IA. Os testes ficam em tests/ na raiz do repositório (estrutura do enunciado). */
module.exports = {
  rootDir: '..',
  roots: ['<rootDir>/tests'],
  testRegex: '.*\\.spec\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/app/tsconfig.json' }],
  },
  testEnvironment: 'node',
  collectCoverageFrom: ['app/src/**/*.ts', '!app/src/main.ts'],
  coverageDirectory: '<rootDir>/app/coverage',
  coverageReporters: ['text', 'text-summary', 'json-summary'],
  coverageThreshold: {
    global: { lines: 70, statements: 70, functions: 70, branches: 60 },
  },
};
