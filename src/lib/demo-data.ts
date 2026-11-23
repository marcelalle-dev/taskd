// ============================================================
// demo-data.ts : données d'exemple reprises des maquettes Figma.
// Elles servent seulement en "mode démo" (quand aucune API n'est
// configurée), pour que toutes les pages soient visitables.
// ============================================================

import type { Applicant, Offer, Review, TimelineItem } from "./types";

const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Ac augue ut adipiscing est magna turpis praesent volutpat volutpat. Amet, id eget aenean viverra a pulvinar.";

const reviews: Review[] = [
  { id: "r1", author: "GADO Renée", authorRole: "Expert en cybersécurité", avatar: "/images/avatars/avatar-1.jpg", rating: 4, date: "Aujourd'hui, 09:27", comment: LOREM },
  { id: "r2", author: "ADAMA Traoré", authorRole: "DG de la banque TANG", avatar: "/images/avatars/avatar-2.jpg", rating: 3, date: "Aujourd'hui, 09:27", comment: LOREM },
  { id: "r3", author: "AISSATOU Tama", authorRole: "Assistante clientèle", avatar: "/images/avatars/avatar-3.jpg", rating: 4, date: "Aujourd'hui, 09:27", comment: LOREM },
  { id: "r4", author: "ADAMA Traoré", authorRole: "DG de la banque TANG", avatar: "/images/avatars/avatar-4.jpg", rating: 3, date: "Aujourd'hui, 09:27", comment: LOREM },
];

const experiences: TimelineItem[] = [
  { id: "x1", place: "JFRH Enterprise", title: "Expert en cybersécurité", period: "Septembre 2017 - Aujourd'hui" },
  { id: "x2", place: "JFRH Enterprise", title: "Expert en cybersécurité", period: "Septembre 2017 - Aujourd'hui" },
  { id: "x3", place: "JFRH Enterprise", title: "Expert en cybersécurité", period: "Septembre 2017 - Aujourd'hui" },
];

const education: TimelineItem[] = [
  { id: "e1", place: "École polytechnique d'Abomey-Calavi", title: "Diplôme d'ingénieur informatique", period: "Septembre 2017 - Aujourd'hui" },
  { id: "e2", place: "École secondaire Les Rois", title: "Obtention du Baccalauréat", period: "Septembre 2017 - Aujourd'hui" },
  { id: "e3", place: "JFRH Enterprise", title: "Expert en cybersécurité", period: "Septembre 2017 - Aujourd'hui" },
];

export const demoApplicants: Applicant[] = [
  {
    id: "jim-hessanon",
    lastName: "HESSANON",
    firstName: "Jim",
    headline: "Expert en cybersécurité",
    email: "jim.hessanon@exemple.com",
    phone: "+229 61000000",
    avatar: "/images/avatars/avatar-jim.jpg",
    quizScore: 65,
    tasksDone: 45,
    recommendations: 45,
    hoursWorked: 45,
    rating: 4,
    reviewCount: 54,
    skills: ["Cybersécurité", "Audit", "Réseaux"],
    reviews,
    experiences,
    education,
  },
  {
    id: "renee-gado",
    lastName: "GADO",
    firstName: "Renée",
    headline: "Développeuse web",
    email: "renee.gado@exemple.com",
    phone: "+229 61000001",
    avatar: "/images/avatars/avatar-1.jpg",
    quizScore: 82,
    tasksDone: 31,
    recommendations: 18,
    hoursWorked: 120,
    rating: 4.5,
    reviewCount: 22,
    skills: ["React", "Conception de site Web", "UI/UX"],
    reviews: reviews.slice(0, 2),
    experiences: experiences.slice(0, 2),
    education: education.slice(0, 2),
  },
  {
    id: "aissatou-tama",
    lastName: "TAMA",
    firstName: "Aissatou",
    headline: "Assistante clientèle",
    email: "aissatou.tama@exemple.com",
    phone: "+229 61000002",
    avatar: "/images/avatars/avatar-3.jpg",
    quizScore: 74,
    tasksDone: 58,
    recommendations: 40,
    hoursWorked: 210,
    rating: 4.2,
    reviewCount: 37,
    skills: ["Relation client", "Saisie de données", "Rédaction"],
    reviews: reviews.slice(1, 4),
    experiences: experiences.slice(0, 1),
    education: education.slice(0, 2),
  },
  {
    id: "adama-traore",
    lastName: "TRAORÉ",
    firstName: "Adama",
    headline: "Analyste financier",
    email: "adama.traore@exemple.com",
    phone: "+229 61000003",
    avatar: "/images/avatars/avatar-2.jpg",
    quizScore: 58,
    tasksDone: 12,
    recommendations: 9,
    hoursWorked: 64,
    rating: 3.6,
    reviewCount: 11,
    skills: ["Finance", "Excel", "Reporting"],
    reviews: reviews.slice(0, 3),
    experiences: experiences.slice(0, 2),
    education: education.slice(1, 3),
  },
  {
    id: "mireille-houngbo",
    lastName: "HOUNGBO",
    firstName: "Mireille",
    headline: "Graphiste",
    email: "mireille.houngbo@exemple.com",
    phone: "+229 61000004",
    avatar: "/images/avatars/avatar-4.jpg",
    quizScore: 91,
    tasksDone: 76,
    recommendations: 51,
    hoursWorked: 340,
    rating: 4.8,
    reviewCount: 63,
    skills: ["Illustration", "Identité visuelle", "Figma"],
    reviews,
    experiences,
    education: education.slice(0, 1),
  },
];

// Offres publiées par d'autres clients, visibles dans « Chercher une tâche ».
export const demoPublicOffers: Offer[] = [
  {
    id: "demo-site-web",
    name: "Conception de site Web",
    currency: "XOF",
    budgetMin: 30000,
    budgetMax: 60000,
    createdAt: "2026-11-18",
    tasks: [
      { id: "demo-t1", offerId: "demo-site-web", title: "Maquette de la page d'accueil", description: "Réaliser la maquette ordinateur et mobile de la page d'accueil à partir de la charte fournie.", deadline: "2026-12-05", attachments: [], skills: ["Figma", "UI/UX"], questions: [], status: "open", createdAt: "2026-11-18" },
      { id: "demo-t2", offerId: "demo-site-web", title: "Intégration HTML/CSS", description: "Intégrer les maquettes validées en HTML/CSS adapté au mobile.", deadline: "2026-12-15", attachments: [], skills: ["HTML", "CSS"], questions: [], status: "open", createdAt: "2026-11-18" },
    ],
  },
  {
    id: "demo-compta",
    name: "Saisie comptable mensuelle",
    currency: "XOF",
    budgetMin: 20000,
    budgetMax: 35000,
    createdAt: "2026-11-20",
    tasks: [
      { id: "demo-t3", offerId: "demo-compta", title: "Saisie des factures de novembre", description: "Saisir une cinquantaine de factures fournisseurs dans le tableur fourni.", deadline: "2026-12-02", attachments: [], skills: ["Excel", "Comptabilité"], questions: [], status: "open", createdAt: "2026-11-20" },
    ],
  },
  {
    id: "demo-audit",
    name: "Audit de sécurité",
    currency: "XOF",
    budgetMin: 150000,
    budgetMax: 250000,
    createdAt: "2026-11-21",
    tasks: [
      { id: "demo-t4", offerId: "demo-audit", title: "Test d'intrusion d'une application web", description: "Audit d'une application de gestion, avec un rapport des failles trouvées.", deadline: "2026-12-20", attachments: [], skills: ["Cybersécurité", "Audit"], questions: [], status: "open", createdAt: "2026-11-21" },
    ],
  },
];
