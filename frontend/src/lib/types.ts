// ============================================================
// types.ts : la "forme" des données échangées avec l'API.
//
// Ces types recopient le contrat OpenAPI (taskd-api-contract.openapi.yaml),
// qui fait foi. Les noms de champs restent donc en snake_case, exactement
// comme dans le JSON de l'API : aucune conversion n'est faite, ce qui évite
// les fautes de correspondance (ex. une erreur 422 sur le champ
// "phone_number" désigne directement le champ du formulaire du même nom).
// ============================================================

// ---------- Commun ----------

// Deux rôles : celui qui délègue et celui qui réalise.
export type Role = "delegator" | "collaborator";

// Montants : entiers en XOF (pas de décimales). max doit être > min.
export type Money = {
  currency: string; // "XOF" par défaut côté API
  min: number;
  max: number;
};

// Réponse paginée : ?page=1&page_size=10
export type Page<T> = {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
};

// Corps d'une réponse d'erreur : { error: { code, details?, correlation_id? } }
export type ApiErrorDetail = { field?: string; code?: string };
export type ApiErrorBody = {
  error: {
    code: string;
    details?: ApiErrorDetail[];
    correlation_id?: string;
  };
};

// ---------- Compte ----------

export type User = {
  id: string;
  last_name: string;
  first_name: string;
  username?: string;
  email: string;
  phone_number?: string;
  profession?: string;
  roles: Role[];
  profile_completed?: boolean; // collaborateur seulement
  avatar_url?: string | null;
  unread_notifications?: number;
  unread_messages?: number;
};

export type RegisterRequest = {
  role: Role;
  last_name: string;
  first_name: string;
  phone_number: string; // format international, ex. +22997000000
  email: string;
  profession: string;
  password: string;
  accept_cgu: boolean; // doit valoir true
};

// ---------- Profil & CV ----------

export type JobProfile = { id: string; title: string; rank: number };

export type Skill = { id: string; name: string };

export type Experience = {
  id?: string;
  name: string;
  start_date: string; // "AAAA-MM"
  end_date?: string | null; // "AAAA-MM" ; null = en cours
  activity?: string;
};

export type CvSkill = {
  skill_id: string;
  name?: string; // lecture seule
  function?: string;
};

export type CvInput = {
  function: string;
  biography?: string;
  experiences?: Experience[];
  skills?: CvSkill[];
};

export type Cv = CvInput;

export type Review = {
  author_name: string;
  author_function?: string;
  rating: number; // 1 à 5
  comment?: string;
  created_at: string;
};

export type PublicProfile = {
  user_id: string;
  full_name: string;
  title?: string;
  avatar_url?: string | null;
  completed_tasks_count: number;
  recommendations_count: number;
  hours_worked: number;
  average_rating: number | null;
  reviews_count: number;
  last_quiz_score?: number | null; // avec ?task_id
  application_id?: string | null; // avec ?task_id
  cv?: Cv;
  reviews?: Review[];
  email?: string; // seulement pour un délégueur autorisé
  phone_number?: string; // seulement pour un délégueur autorisé
};

// ---------- Offres ----------

export type OfferStatus = "draft" | "pending" | "in_progress" | "completed";

export type OfferInput = {
  name: string; // 5 à 120 caractères
  description?: string;
  budget: Money;
};

export type OfferSummary = {
  id: string;
  name: string;
  description?: string;
  status: OfferStatus;
  budget: Money;
  skills?: Skill[];
  nearest_deadline?: string | null;
  tasks_count: number;
  applications_count: number;
  created_at: string;
};

export type Offer = OfferSummary & {
  available_tasks_count?: number;
  tasks: Task[];
  budget_warning?: boolean;
};

// ---------- Tâches ----------

export type TaskStatus =
  | "draft"
  | "published"
  | "assigned"
  | "in_progress"
  | "delivered"
  | "completed"
  | "cancelled"
  | "disputed";

export type Level = "beginner" | "intermediate" | "advanced" | "expert";

export type Attachment = {
  id: string;
  name: string;
  type: string; // type MIME
  size: number; // octets
};

export type Task = {
  id: string;
  offer_id: string;
  name: string;
  description: string;
  deadline: string; // ISO 8601 avec fuseau
  status: TaskStatus;
  required_level?: Level;
  budget?: Money;
  places_count?: number;
  places_left?: number;
  skills?: Skill[];
  attachments?: Attachment[];
  has_quiz?: boolean;
  applications_count?: number;
};

// Étape 1 de l'assistant (POST /offers/{offer_id}/tasks)
export type TaskStep1 = {
  name: string; // 5 à 120, unique dans l'offre
  description: string; // 30 à 5000
  deadline: string; // date-time, au plus tôt demain (UTC)
};

// PATCH /tasks/{task_id} : tous les champs sont facultatifs
export type TaskUpdate = Partial<TaskStep1> & {
  skill_ids?: string[]; // 1 à 8
  required_level?: Level;
  budget?: Money;
  places_count?: number;
  status?: "completed";
};

// ---------- Tâches ouvertes (côté collaborateur) ----------

export type OpenTaskSummary = {
  id: string;
  name: string;
  description: string; // tronquée
  skills: Skill[];
  budget: Money;
  deadline: string;
  delegator_name: string;
  already_applied: boolean;
};

export type OpenTaskDetail = OpenTaskSummary & {
  required_level?: Level;
  places_left?: number;
  attachments?: Attachment[];
  has_quiz?: boolean;
  quiz_questions_count?: number;
  delegator_average_rating?: number | null;
  delegator_reviews_count?: number;
  delegator_reviews?: Review[];
};

// ---------- Candidatures ----------

export type ApplicationStatus =
  | "pending_quiz"
  | "submitted"
  | "selected"
  | "accepted"
  | "rejected"
  | "declined"
  | "withdrawn"
  | "expired";

export type Application = {
  id: string;
  task_id: string;
  status: ApplicationStatus;
  motivation_message?: string | null;
  applied_at: string;
  quiz_score?: number | null;
  agreed_amount?: number | null;
  respond_before?: string | null;
  candidate?: {
    user_id: string;
    full_name: string;
    title?: string;
    avatar_url?: string | null;
    average_rating?: number | null;
    reviews_count?: number;
    bio_excerpt?: string;
  };
};

// ---------- Quiz ----------

export type QuizOptionInput = { label: string; is_correct: boolean };

export type QuizQuestionInput = {
  statement: string; // 10 à 500
  duration_seconds?: number; // 60 par défaut
  options: QuizOptionInput[]; // 2 à 6, exactement une is_correct
};

export type QuizInput = {
  title: string;
  questions: QuizQuestionInput[]; // 1 à 30
};

export type Quiz = QuizInput & { id: string; locked?: boolean };

export type QuizAttempt = {
  id: string;
  task_id: string;
  questions_count: number;
  started_at: string;
  expires_at: string; // horloge serveur
};

export type QuizAttemptSummary = {
  id: string;
  task_name: string;
  offer_name: string;
  status: "to_take" | "completed" | "expired";
  score: number | null;
  date: string;
};

export type QuizQuestionPublic = {
  id: string;
  position: number;
  statement: string;
  options: { id: string; label: string }[]; // jamais is_correct
};

export type QuizResult = { score: number; threshold?: number };

export type AttemptState = {
  completed: boolean;
  current_index: number; // à partir de 1
  questions_count: number;
  expires_at: string;
  question: QuizQuestionPublic | null;
  result: QuizResult | null;
};
