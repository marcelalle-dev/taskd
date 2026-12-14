import type { Application, Offer, OpenTaskDetail, PublicProfile, Task, User } from "@/lib/types";

// Données d'exemple au format du contrat, à compléter test par test avec { ...task, champ: valeur }.

export const delegator: User = {
  id: "u-del",
  last_name: "Doe",
  first_name: "Ada",
  email: "ada@example.com",
  roles: ["delegator"],
  avatar_url: null,
};

export const collaborator: User = {
  id: "u-col",
  last_name: "Kossi",
  first_name: "Ama",
  email: "ama@example.com",
  roles: ["collaborator"],
  profile_completed: true,
  avatar_url: null,
};

export const both: User = { ...delegator, id: "u-both", roles: ["delegator", "collaborator"] };

export const skills = [
  { id: "s-1", name: "Design graphique" },
  { id: "s-2", name: "Développement web" },
];

export const task: Task = {
  id: "t-1",
  offer_id: "o-1",
  name: "Maquette accueil",
  description: "Réaliser la maquette de la page d'accueil du site.",
  deadline: "2026-12-20T22:59:59Z",
  status: "draft",
  required_level: "advanced",
  budget: { currency: "XOF", min: 60000, max: 90000 },
  places_count: 1,
  places_left: 1,
  skills: [skills[0]],
  attachments: [],
  has_quiz: false,
  applications_count: 0,
};

export const offer: Offer = {
  id: "o-1",
  name: "Refonte du site",
  description: "Site vitrine",
  status: "pending",
  budget: { currency: "XOF", min: 50000, max: 200000 },
  skills: [skills[0]],
  nearest_deadline: "2026-12-20T22:59:59Z",
  tasks_count: 1,
  applications_count: 2,
  created_at: "2026-12-01T10:00:00Z",
  available_tasks_count: 1,
  tasks: [{ ...task, status: "published" }],
  budget_warning: false,
};

export const openTask: OpenTaskDetail = {
  id: "t-1",
  name: "Maquette accueil",
  description: "Réaliser la maquette de la page d'accueil du site.",
  skills: [skills[0]],
  budget: { currency: "XOF", min: 60000, max: 90000 },
  deadline: "2026-12-20T22:59:59Z",
  delegator_name: "Ada Doe",
  already_applied: false,
  required_level: "advanced",
  places_left: 1,
  attachments: [{ id: "a-1", name: "brief.pdf", type: "application/pdf", size: 2048 }],
  has_quiz: true,
  quiz_questions_count: 2,
  delegator_average_rating: null,
  delegator_reviews_count: 0,
  delegator_reviews: [],
};

export const application: Application = {
  id: "ap-1",
  task_id: "t-1",
  status: "submitted",
  motivation_message: "Motivée !",
  applied_at: "2026-12-02T10:00:00Z",
  quiz_score: 80,
  agreed_amount: null,
  respond_before: null,
  candidate: { user_id: "u-col", full_name: "Ama Kossi", title: "Designer UI", avatar_url: null, average_rating: null, reviews_count: 0, bio_excerpt: "Je dessine." },
};

export const profile: PublicProfile = {
  user_id: "u-col",
  full_name: "Ama Kossi",
  title: "Designer UI",
  avatar_url: null,
  completed_tasks_count: 3,
  recommendations_count: 0,
  hours_worked: 0,
  average_rating: null,
  reviews_count: 0,
  last_quiz_score: 80,
  application_id: "ap-1",
  cv: {
    function: "Designer",
    biography: "Je dessine.",
    experiences: [{ id: "e-1", name: "Agence X", start_date: "2023-01", end_date: null, activity: "UI" }],
    skills: [{ skill_id: "s-1", name: "Design graphique", function: "expert" }],
  },
  reviews: [],
};

export const page = <T,>(items: T[], extra: Partial<{ page: number; total: number; has_more: boolean }> = {}) => ({
  items,
  page: 1,
  page_size: 10,
  total: items.length,
  has_more: false,
  ...extra,
});
