// ============================================================
// validation.ts : vérifie ce que l'utilisateur a saisi dans les formulaires,
// AVANT l'envoi, avec les mêmes règles que le contrat OpenAPI.
// Le serveur revérifie tout (erreur 422 + error.details) : ces contrôles
// servent seulement à afficher l'erreur plus tôt.
//
// Principe : on reçoit les valeurs, on renvoie un objet d'erreurs.
//   - objet vide {}                                   -> tout est valide
//   - { password: "Saisissez votre mot de passe." }   -> ce champ est invalide
// Les clés sont les noms de champs de l'API (snake_case), pour pouvoir
// mélanger ces erreurs avec celles renvoyées par le serveur.
// ============================================================

// ------------------------------------------------------------
// Connexion
// ------------------------------------------------------------

export type LoginValues = {
  identifier: string; // nom d'utilisateur OU email
  password: string;
};

// Partial<X> = "X avec tous les champs optionnels".
export type LoginErrors = Partial<LoginValues>;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {};
  if (values.identifier.trim() === "") errors.identifier = "Saisissez votre nom d'utilisateur ou votre email.";
  if (values.password === "") errors.password = "Saisissez votre mot de passe.";
  return errors;
}

// ------------------------------------------------------------
// Inscription (RegisterRequest du contrat, sans `role` qui vient de la page)
// ------------------------------------------------------------

export type RegisterValues = {
  last_name: string;
  first_name: string;
  phone_number: string; // format international, ex. +22997000000
  email: string;
  profession: string;
  password: string; // 8 caractères minimum, au moins une lettre et un chiffre
  accept_cgu: boolean; // doit être coché
};

export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>;

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {};
  void values; // ligne temporaire : évite un avertissement "values non utilisé". À supprimer.

  // TODO(human): règles de validation du formulaire d'inscription.
  // Remplir `errors` pour chaque champ invalide de `values`, avec les règles du contrat :
  //  - last_name, first_name, profession : obligatoires
  //  - phone_number : format international (ex. "+22997000000")
  //  - email : EMAIL_REGEX
  //  - password : 8 caractères minimum, au moins une lettre ET un chiffre
  //  - accept_cgu : doit valoir true
  // Exemple : if (values.last_name.trim() === "") errors.last_name = "Le nom est obligatoire.";

  return errors;
}

// ------------------------------------------------------------
// Offre (OfferInput : name 5..120, budget.max > budget.min)
// ------------------------------------------------------------

// Les montants arrivent des champs sous forme de texte ("30000").
export type OfferValues = {
  name: string;
  description: string;
  budgetMin: string;
  budgetMax: string;
};

export type OfferErrors = Partial<OfferValues>;

// Convertit "30 000" ou "30000" en nombre entier ; renvoie NaN sinon.
export function parseAmount(text: string): number {
  const cleaned = text.replace(/\s/g, "");
  return /^\d+$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}

// Règle commune aux budgets d'offre et de tâche (schéma Money du contrat).
export function validateBudget(minText: string, maxText: string): { min?: string; max?: string } {
  const errors: { min?: string; max?: string } = {};
  const min = parseAmount(minText);
  const max = parseAmount(maxText);
  if (Number.isNaN(min) || min < 1) errors.min = "Indiquez un montant minimum (entier en XOF).";
  if (Number.isNaN(max) || max < 1) errors.max = "Indiquez un montant maximum (entier en XOF).";
  else if (!errors.min && max <= min) errors.max = "Le maximum doit être strictement supérieur au minimum.";
  return errors;
}

export function validateOffer(values: OfferValues): OfferErrors {
  const errors: OfferErrors = {};
  const name = values.name.trim();
  if (name.length < 5 || name.length > 120) errors.name = "Le nom de l'offre doit faire entre 5 et 120 caractères.";
  const budget = validateBudget(values.budgetMin, values.budgetMax);
  if (budget.min) errors.budgetMin = budget.min;
  if (budget.max) errors.budgetMax = budget.max;
  return errors;
}

// ------------------------------------------------------------
// Tâche, étape 1 (TaskStep1 : name 5..120, description 30..5000, deadline >= demain)
// ------------------------------------------------------------

export type TaskValues = {
  name: string;
  description: string;
  deadline: string; // "AAAA-MM-JJ", fourni par <input type="date">
};

export type TaskErrors = Partial<TaskValues>;

export function validateTask(values: TaskValues, tomorrow: string): TaskErrors {
  const errors: TaskErrors = {};
  const name = values.name.trim();
  const description = values.description.trim();
  if (name.length < 5 || name.length > 120) errors.name = "Le titre doit faire entre 5 et 120 caractères.";
  if (description.length < 30 || description.length > 5000) {
    errors.description = "La description doit faire entre 30 et 5000 caractères.";
  }
  if (values.deadline === "") errors.deadline = "Choisissez une date limite.";
  // Les dates "AAAA-MM-JJ" se comparent correctement comme du texte.
  else if (values.deadline < tomorrow) errors.deadline = "La date limite doit être au plus tôt demain.";
  return errors;
}

// ------------------------------------------------------------
// Pièces jointes : jpg, png, pdf, docx, ppt, pptx ; 50 Mo / fichier ;
// 250 Mo et 10 fichiers par tâche. Le serveur vérifie le contenu réel.
// ------------------------------------------------------------

export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "pdf", "docx", "ppt", "pptx"];
export const MAX_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_FILES_PER_TASK = 10;
export const MAX_TOTAL_SIZE = 250 * 1024 * 1024;

// Renvoie un message d'erreur, ou null si le fichier est accepté.
export function validateAttachment(file: { name: string; size: number }): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `« ${file.name} » : format non accepté (jpg, png, pdf, docx, ppt, pptx).`;
  }
  if (file.size > MAX_FILE_SIZE) return `« ${file.name} » dépasse 50 Mo.`;
  if (file.size === 0) return `« ${file.name} » est vide.`;
  return null;
}
