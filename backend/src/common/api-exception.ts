import { HttpException } from '@nestjs/common';

// Détail d'une erreur de validation : le champ (nom du JSON) et un code stable.
export type ApiErrorDetail = { field?: string; code?: string };

// Erreur au format du contrat : { error: { code, details } }.
// L'API ne renvoie jamais de phrase : c'est le frontend (lib/errors.ts)
// qui choisit le texte affiché à partir du code.
export class ApiException extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    readonly details?: ApiErrorDetail[],
    readonly headers?: Record<string, string>,
  ) {
    super({ code, details }, status);
  }
}

// Raccourcis pour les cas fréquents.
export const notFound = () => new ApiException(404, 'NOT_FOUND');
export const forbidden = (code = 'FORBIDDEN') => new ApiException(403, code);
export const conflict = (code: string) => new ApiException(409, code);
export const invalid = (field: string, code = 'INVALID_FORMAT') =>
  new ApiException(422, 'VALIDATION_ERROR', [{ field, code }]);
