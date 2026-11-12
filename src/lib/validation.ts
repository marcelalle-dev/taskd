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
