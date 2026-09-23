export function validateEnvironment(config: Record<string, unknown>) {
  if (config.NODE_ENV === 'production') {
    const secret =
      typeof config.JWT_SECRET === 'string' ? config.JWT_SECRET : '';
    if (
      secret.length < 32 ||
      /troque|secret|sua-chave|example|change/i.test(secret)
    ) {
      throw new Error(
        'JWT_SECRET deve ser uma chave aleatória com pelo menos 32 caracteres.',
      );
    }
    const origins = (
      typeof config.CORS_ORIGINS === 'string' ? config.CORS_ORIGINS : ''
    )
      .split(',')
      .filter(Boolean);
    if (
      !origins.length ||
      origins.some((origin) => {
        if (
          ['capacitor://localhost', 'ionic://localhost'].includes(origin.trim())
        ) {
          return false;
        }
        try {
          const url = new URL(origin.trim());
          return (
            !['http:', 'https:'].includes(url.protocol) ||
            url.origin !== origin.trim()
          );
        } catch {
          return true;
        }
      })
    ) {
      throw new Error(
        'CORS_ORIGINS deve conter origens explícitas separadas por vírgula.',
      );
    }
    if (!config.DATABASE_URL) throw new Error('DATABASE_URL é obrigatória.');
    if (config.ENABLE_AUTH_SIMULATOR === 'true') {
      throw new Error(
        'O simulador de autenticação não pode ser habilitado em produção.',
      );
    }
  }
  return config;
}
