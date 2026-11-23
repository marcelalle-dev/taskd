// ============================================================
// validation.ts : vérifie ce que l'utilisateur a saisi dans les formulaires.
// Ce fichier ne contient AUCUN affichage : seulement des types et des fonctions.
// Principe : on reçoit les valeurs, on renvoie un objet d'erreurs.
//   - objet vide {}                          -> tout est valide
//   - { password: "Saisissez votre mot de passe." } -> ce champ est invalide
// ============================================================

// Les champs du formulaire de connexion. Chaque champ est un texte (string).
export type LoginValues = {
  identifier: string; // nom d'utilisateur OU email
  password: string;
};

// Les champs du formulaire d'inscription.
export type RegisterValues = {
  lastName: string;
  firstName: string;
  phone: string;
  email: string;
  profession: string;
  password: string;
};

// Partial<X> = "X avec tous les champs optionnels".
// Ainsi LoginErrors = { identifier?: string; password?: string }.
// On ne remplit que les champs qui ont une erreur, les autres restent absents.
export type LoginErrors = Partial<LoginValues>;
export type RegisterErrors = Partial<RegisterValues>;

// Expression régulière : "au moins 1 caractère" + "@" + "au moins 1 caractère" + "." + "au moins 1 caractère".
// EMAIL_REGEX.test("marie@exemple.com") -> true ; EMAIL_REGEX.test("marie") -> false
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(values: LoginValues): LoginErrors {
  // On part d'un objet vide et on ajoute une erreur par règle non respectée.
  const errors: LoginErrors = {};

  // .trim() enlève les espaces au début et à la fin : "   " devient "" (donc vide).
  if (values.identifier.trim() === "") {
    errors.identifier = "Saisissez votre nom d'utilisateur ou votre email.";
  }
  if (values.password === "") {
    errors.password = "Saisissez votre mot de passe.";
  }

  return errors;
}

export function validateRegister(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {};
  void values; // ligne temporaire : évite un avertissement "values non utilisé". À supprimer.

  // TODO(human): règles de validation du formulaire d'inscription.
  // Remplir `errors` pour chaque champ invalide de `values`
  // (lastName, firstName, phone, email, profession, password).
  // Exemple : if (values.lastName.trim() === "") errors.lastName = "Le nom est obligatoire.";

  return errors;
}

// ------------------------------------------------------------
// Création d'une offre (page "Déléguer une tâche")
// ------------------------------------------------------------

// Les montants arrivent des champs sous forme de texte ("30000").
export type OfferValues = {
  name: string;
  budgetMin: string;
  budgetMax: string;
};

export type OfferErrors = Partial<OfferValues>;

// Convertit "30 000" ou "30000" en nombre ; renvoie NaN si ce n'est pas un nombre.
export function parseAmount(text: string): number {
  const cleaned = text.replace(/\s/g, "");
  return /^\d+$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}

export function validateOffer(values: OfferValues): OfferErrors {
  const errors: OfferErrors = {};
  const min = parseAmount(values.budgetMin);
  const max = parseAmount(values.budgetMax);

  if (values.name.trim() === "") errors.name = "Donnez un nom à votre offre.";
  if (Number.isNaN(min) || min <= 0) errors.budgetMin = "Indiquez un budget minimum (nombre entier).";
  if (Number.isNaN(max) || max <= 0) errors.budgetMax = "Indiquez un budget maximum (nombre entier).";
  // On ne compare que si les deux montants sont valides.
  else if (!errors.budgetMin && max < min) errors.budgetMax = "Le maximum doit être supérieur ou égal au minimum.";

  return errors;
}

// ------------------------------------------------------------
// Description d'une tâche (1re étape de l'assistant)
// ------------------------------------------------------------

export type TaskValues = {
  title: string;
  description: string;
  deadline: string; // "AAAA-MM-JJ", fourni par <input type="date">
};

export type TaskErrors = Partial<TaskValues>;

export function validateTask(values: TaskValues, today = new Date().toISOString().slice(0, 10)): TaskErrors {
  const errors: TaskErrors = {};
  if (values.title.trim() === "") errors.title = "Donnez un titre à la tâche.";
  if (values.description.trim().length < 20) {
    errors.description = "Décrivez la tâche en quelques phrases (20 caractères minimum).";
  }
  if (values.deadline === "") errors.deadline = "Choisissez une date limite.";
  // Les dates "AAAA-MM-JJ" se comparent correctement comme du texte.
  else if (values.deadline < today) errors.deadline = "La date limite ne peut pas être passée.";
  return errors;
}

// ------------------------------------------------------------
// Pièces jointes (2e étape de l'assistant)
// ------------------------------------------------------------

// Formats annoncés sur la maquette : jpg, png, pdf, docx, ppt.
export const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "pdf", "docx", "ppt", "pptx"];
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 Mo

// Renvoie un message d'erreur, ou null si le fichier est accepté.
export function validateAttachment(file: { name: string; size: number }): string | null {
  // "rapport.final.PDF" -> "pdf" (on prend ce qui suit le DERNIER point)
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return `« ${file.name} » : format non accepté (jpg, png, pdf, docx, ppt).`;
  }
  if (file.size > MAX_FILE_SIZE) return `« ${file.name} » dépasse 50 Mo.`;
  if (file.size === 0) return `« ${file.name} » est vide.`;
  return null;
}
