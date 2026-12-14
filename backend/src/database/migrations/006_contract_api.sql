-- =====================================================================
-- 006 : ajouts nécessaires au contrat OpenAPI suivi par le frontend.
-- Les migrations 001 à 005 restent inchangées : on ne fait qu'AJOUTER.
-- =====================================================================

-- Une offre est "brouillon" tant qu'elle n'a jamais été publiée.
ALTER TABLE offer.offers ADD COLUMN IF NOT EXISTS published_at timestamptz;
COMMENT ON COLUMN offer.offers.published_at IS
  'Date de la première publication. NULL = brouillon. Le statut affiché est calculé à partir des tâches.';

-- Ordre des questions d'un quiz (le passage se fait question par question).
ALTER TABLE offer.questions ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0;
COMMENT ON COLUMN offer.questions.position IS 'Rang de la question dans le quiz, à partir de 1.';

-- Le chrono d'un test démarre quand le candidat l'ouvre, pas quand il postule.
ALTER TABLE offer.quiz_attempts ADD COLUMN IF NOT EXISTS opened_at timestamptz;
COMMENT ON COLUMN offer.quiz_attempts.opened_at IS
  'Première ouverture du test : point de départ du chrono de la première question. NULL = pas encore commencé.';

-- ---------------------------------------------------------------------
-- task_applications : candidature d'un collaborateur à une TÂCHE.
-- offer.applications (003) reste liée à l'offre ; le contrat, lui,
-- fait postuler à une tâche précise, avec un identifiant propre.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS offer.task_applications (
  id                  uuid        NOT NULL DEFAULT gen_random_uuid(),
  task_id             uuid        NOT NULL,
  collaborator_id     uuid        NOT NULL,
  status              text        NOT NULL DEFAULT 'submitted',
  motivation_message  text,
  applied_at          timestamptz NOT NULL DEFAULT now(),
  agreed_amount       bigint,
  respond_before      timestamptz,
  rejection_reason    text,
  decided_at          timestamptz,
  responded_at        timestamptz,
  withdrawn_at        timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pk_task_applications PRIMARY KEY (id),
  CONSTRAINT fk_task_applications_task FOREIGN KEY (task_id)
    REFERENCES offer.tasks (id) ON DELETE RESTRICT,
  CONSTRAINT fk_task_applications_collaborator FOREIGN KEY (collaborator_id)
    REFERENCES identity.collaborators (user_id) ON DELETE RESTRICT,
  CONSTRAINT ck_task_applications_status CHECK (status IN
    ('pending_quiz','submitted','selected','accepted','rejected','declined','withdrawn','expired')),
  CONSTRAINT ck_task_applications_motivation_length CHECK (char_length(motivation_message) <= 1000),
  CONSTRAINT ck_task_applications_agreed_amount_positive CHECK (agreed_amount IS NULL OR agreed_amount > 0)
);
-- Une seule candidature "vivante" par collaborateur et par tâche (on peut repostuler après un retrait).
CREATE UNIQUE INDEX IF NOT EXISTS uq_task_applications_active
  ON offer.task_applications (task_id, collaborator_id) WHERE status <> 'withdrawn';
CREATE INDEX IF NOT EXISTS ix_task_applications_task_status
  ON offer.task_applications (task_id, status);
CREATE OR REPLACE TRIGGER trg_task_applications_set_updated_at
  BEFORE UPDATE ON offer.task_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
COMMENT ON TABLE offer.task_applications IS 'Candidature à une tâche (contrat OpenAPI du frontend).';

-- ---------------------------------------------------------------------
-- Référentiel de compétences de départ (l'assistant en exige au moins une).
-- ---------------------------------------------------------------------
INSERT INTO offer.skills (name)
SELECT s.name
FROM (VALUES
  ('Rédaction'), ('Traduction'), ('Saisie de données'), ('Design graphique'),
  ('Montage vidéo'), ('Développement web'), ('Développement mobile'), ('Marketing digital'),
  ('Gestion des réseaux sociaux'), ('Comptabilité'), ('Excel'), ('Photographie'),
  ('Service client'), ('Gestion de projet'), ('Analyse de données'), ('Support informatique')
) AS s(name)
WHERE NOT EXISTS (SELECT 1 FROM offer.skills k WHERE lower(k.name) = lower(s.name));
