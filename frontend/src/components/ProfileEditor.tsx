"use client";
// ============================================================
// ProfileEditor.tsx : "Mon profil" du collaborateur.
//  - profils métier (max 5) : GET/POST/DELETE /me/job-profiles
//  - CV : GET /me/cv et PUT /me/cv (remplace tout : expériences et compétences)
// Un profil incomplet empêche de postuler (PROFILE_INCOMPLETE).
// Le contrat ne précise pas ce qui rend `profile_completed` vrai.
// ============================================================

import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TrashIcon } from "@/components/Icons";
import { TextAreaField } from "@/components/TextAreaField";
import { TextField } from "@/components/TextField";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { setUser } from "@/lib/session";
import type { Cv, Experience, JobProfile, Skill } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useSession } from "@/lib/useSession";
import styles from "@/components/dashboard/dashboard.module.css";

const MAX_JOB_PROFILES = 5;

async function loadProfile(): Promise<{ jobProfiles: JobProfile[]; cv: Cv; skills: Skill[] }> {
  const [jobProfiles, cv, skills] = await Promise.all([api.listJobProfiles(), api.getCv(), api.listSkills()]);
  return { jobProfiles, cv, skills };
}

export function ProfileEditor() {
  const load = useCallback(() => loadProfile(), []);
  const { data, error, reload } = useApi(load);
  if (error) return <p className={`${styles.message} ${styles.error}`}>{error}</p>;
  if (!data) return <p className={styles.message}>Chargement du profil…</p>;
  return <ProfileForms jobProfiles={data.jobProfiles} cv={data.cv} skills={data.skills} onSaved={reload} />;
}

type FormsProps = { jobProfiles: JobProfile[]; cv: Cv; skills: Skill[]; onSaved: () => void };

function ProfileForms({ jobProfiles, cv, skills, onSaved }: FormsProps) {
  const { user } = useSession();
  // --- Profils métier ---
  const [title, setTitle] = useState("");
  const [jobError, setJobError] = useState<string | null>(null);

  async function addJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = title.trim();
    if (clean.length < 3 || clean.length > 80) return setJobError("Le titre doit faire entre 3 et 80 caractères.");
    try {
      await api.addJobProfile(clean);
      setTitle("");
      setJobError(null);
      onSaved();
    } catch (err) {
      setJobError(errorMessage(err));
    }
  }

  async function removeJob(id: string) {
    try {
      await api.deleteJobProfile(id);
      onSaved();
    } catch (err) {
      setJobError(errorMessage(err));
    }
  }

  // --- CV ---
  const [fn, setFn] = useState(cv.function ?? "");
  const [bio, setBio] = useState(cv.biography ?? "");
  const [experiences, setExperiences] = useState<Experience[]>(cv.experiences ?? []);
  const [skillIds, setSkillIds] = useState<string[]>((cv.skills ?? []).map((s) => s.skill_id));
  const [cvErrors, setCvErrors] = useState<Record<string, string>>({});
  const [cvMessage, setCvMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function updateExperience(index: number, changes: Partial<Experience>) {
    setExperiences(experiences.map((e, i) => (i === index ? { ...e, ...changes } : e)));
  }

  async function saveCv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fn.trim() === "") return setCvErrors({ function: "Indiquez votre fonction." });
    const month = /^\d{4}-\d{2}$/;
    if (experiences.some((e) => e.name.trim() === "" || !month.test(e.start_date) || (e.end_date && !month.test(e.end_date)))) {
      return setCvErrors({ experiences: "Chaque expérience a un nom et des dates au format AAAA-MM." });
    }
    setSaving(true);
    setCvErrors({});
    setCvMessage(null);
    try {
      await api.saveCv({
        function: fn.trim(),
        biography: bio.trim() || undefined,
        experiences: experiences.map((e) => ({ ...e, end_date: e.end_date || null })),
        skills: skillIds.map((skill_id) => ({ skill_id })),
      });
      // profile_completed a pu changer : on relit l'utilisateur.
      setUser(await api.me());
      setCvMessage("CV enregistré.");
    } catch (err) {
      setCvErrors(fieldErrors(err));
      setCvMessage(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Mon profil</h1>
          <p className={styles.lead}>
            {user?.profile_completed === false
              ? "Profil incomplet : complétez votre CV pour pouvoir postuler."
              : "Votre profil est visible par les délégueurs auxquels vous postulez."}
          </p>
        </div>
      </header>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>Profils métier ({jobProfiles.length}/{MAX_JOB_PROFILES})</h2>
        <ul className={styles.taskList}>
          {jobProfiles.map((job) => (
            <li key={job.id} className={styles.taskRow}>
              <strong>{job.title}</strong>
              {job.rank === 1 && <span>Affiché sous votre nom</span>}
              <button type="button" aria-label={`Supprimer ${job.title}`} onClick={() => removeJob(job.id)}>
                <TrashIcon size={18} />
              </button>
            </li>
          ))}
        </ul>
        {jobProfiles.length < MAX_JOB_PROFILES && (
          <form onSubmit={addJob} noValidate style={{ display: "flex", gap: "1rem", alignItems: "flex-end" }}>
            <TextField label="Nouveau profil métier" name="job-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" size="sm" variant="outline">
              Ajouter
            </Button>
          </form>
        )}
        {jobError && <p className={`${styles.message} ${styles.error}`}>{jobError}</p>}
      </section>

      <form onSubmit={saveCv} noValidate className={styles.card} style={{ marginTop: "1.5rem" }}>
        <h2 className={styles.cardTitle}>CV</h2>
        <TextField label="Fonction" name="function" value={fn} onChange={(e) => setFn(e.target.value)} error={cvErrors.function} />
        <TextAreaField
          label="Biographie (2000 caractères max.)"
          name="biography"
          maxLength={2000}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          error={cvErrors.biography}
        />

        <fieldset style={{ border: 0, padding: 0, marginTop: "1rem" }}>
          <legend className={styles.cardTitle}>Expériences</legend>
          {experiences.map((exp, index) => (
            <div key={exp.id ?? index} style={{ display: "grid", gap: "0.5rem", gridTemplateColumns: "2fr 1fr 1fr auto", alignItems: "end" }}>
              <TextField label="Nom" name={`exp-${index}-name`} value={exp.name} onChange={(e) => updateExperience(index, { name: e.target.value })} />
              <TextField
                label="Début (AAAA-MM)"
                name={`exp-${index}-start`}
                type="month"
                value={exp.start_date}
                onChange={(e) => updateExperience(index, { start_date: e.target.value })}
              />
              <TextField
                label="Fin (vide = en cours)"
                name={`exp-${index}-end`}
                type="month"
                value={exp.end_date ?? ""}
                onChange={(e) => updateExperience(index, { end_date: e.target.value || null })}
              />
              <button type="button" aria-label="Retirer cette expérience" onClick={() => setExperiences(experiences.filter((_, i) => i !== index))}>
                <TrashIcon size={18} />
              </button>
            </div>
          ))}
          <Button type="button" size="sm" variant="outline" onClick={() => setExperiences([...experiences, { name: "", start_date: "", end_date: null }])}>
            Ajouter une expérience
          </Button>
          {cvErrors.experiences && <p className={`${styles.message} ${styles.error}`}>{cvErrors.experiences}</p>}
        </fieldset>

        <fieldset style={{ border: 0, padding: 0, marginTop: "1rem" }}>
          <legend className={styles.cardTitle}>Compétences</legend>
          <ul className={styles.tags}>
            {skills.map((skill) => (
              <li key={skill.id}>
                <label className={styles.tag}>
                  <input
                    type="checkbox"
                    checked={skillIds.includes(skill.id)}
                    onChange={(e) =>
                      setSkillIds(e.target.checked ? [...skillIds, skill.id] : skillIds.filter((id) => id !== skill.id))
                    }
                  />{" "}
                  {skill.name}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <Button type="submit" disabled={saving} style={{ marginTop: "1rem" }}>
          {saving ? "Enregistrement…" : "Enregistrer le CV"}
        </Button>
        {cvMessage && (
          <p role="status" className={styles.message}>
            {cvMessage}
          </p>
        )}
      </form>
    </div>
  );
}
