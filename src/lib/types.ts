// ============================================================
// types.ts : la "forme" des données manipulées par le site.
// Aucun code ici, seulement des définitions TypeScript : elles
// permettent à l'éditeur de signaler une faute de frappe dans un
// nom de champ avant même de lancer le site.
// ============================================================

// Deux sortes de comptes : celui qui délègue (client) et celui qui réalise (freelancer).
export type Role = "client" | "freelancer";

export type User = {
  id: string;
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
  profession: string;
  role: Role;
};

// Ce que renvoie l'API après une connexion ou une inscription réussie.
export type Session = {
  token: string;
  user: User;
};

export type Currency = "XOF" | "EUR" | "USD";

// Une pièce jointe telle qu'enregistrée (le fichier lui-même est envoyé à part).
export type Attachment = {
  id: string;
  name: string;
  size: number; // en octets
  type: string; // type MIME, ex. "image/png"
};

// Une question du petit test que le client prépare pour les postulants.
export type Question = {
  id: string;
  prompt: string; // l'énoncé
  answers: string[]; // les réponses proposées
  correctAnswer: number; // position de la bonne réponse dans `answers` (0 = la première)
};

export type TaskStatus = "open" | "in_progress" | "done";

export type Task = {
  id: string;
  offerId: string;
  title: string;
  description: string;
  deadline: string; // date au format AAAA-MM-JJ
  attachments: Attachment[];
  skills: string[];
  questions: Question[];
  status: TaskStatus;
  createdAt: string;
};

// Une offre regroupe une ou plusieurs tâches avec un budget global.
export type Offer = {
  id: string;
  name: string;
  currency: Currency;
  budgetMin: number;
  budgetMax: number;
  createdAt: string;
  tasks: Task[];
};

// Les données saisies pour créer une tâche (l'API ajoute id, statut, date…).
export type NewTask = Pick<Task, "title" | "description" | "deadline" | "attachments" | "skills" | "questions">;
export type NewOffer = Pick<Offer, "name" | "currency" | "budgetMin" | "budgetMax">;

export type Review = {
  id: string;
  author: string;
  authorRole: string;
  avatar: string;
  rating: number; // de 0 à 5
  date: string;
  comment: string;
};

// Une ligne du portfolio : une expérience ou une formation.
export type TimelineItem = {
  id: string;
  place: string;
  title: string;
  period: string;
};

export type Applicant = {
  id: string;
  lastName: string;
  firstName: string;
  headline: string; // ex. "Expert en cybersécurité"
  email: string;
  phone: string;
  avatar: string;
  quizScore: number; // de 0 à 100
  tasksDone: number;
  recommendations: number;
  hoursWorked: number;
  rating: number;
  reviewCount: number;
  skills: string[];
  cvUrl?: string; // absent si le postulant n'a pas déposé de CV
  reviews: Review[];
  experiences: TimelineItem[];
  education: TimelineItem[];
};

// Décision du client sur un postulant.
export type Decision = "pending" | "accepted" | "rejected";
