import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Marca uma rota que não exige chave de API. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
