"use client";
// ============================================================
// OfferForm.tsx : "Associez une ou plusieurs tâches".
// Le délégueur nomme son offre et fixe un budget (entiers en XOF).
// "Ajouter une tâche" crée l'offre en brouillon (POST /offers) puis
// ouvre l'assistant de création de tâche (/delegate/<id de l'offre>).
// ============================================================

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { TextAreaField } from "@/components/TextAreaField";
import { TextField } from "@/components/TextField";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { parseAmount, validateOffer, type OfferErrors, type OfferValues } from "@/lib/validation";
import formStyles from "@/components/Form.module.css";
import styles from "./OfferForm.module.css";

// Correspondance entre les champs de l'API (error.details[].field) et ceux du formulaire.
const API_FIELDS: Record<string, keyof OfferValues> = {
  name: "name",
  description: "description",
  "budget.min": "budgetMin",
  "budget.max": "budgetMax",
};

export function OfferForm() {
  const router = useRouter();
  const [values, setValues] = useState<OfferValues>({ name: "", description: "", budgetMin: "", budgetMax: "" });
  const [errors, setErrors] = useState<OfferErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setValues({ ...values, [name]: value });
    setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const newErrors = validateOffer(values);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    setServerError(null);
    try {
      const offer = await api.createOffer({
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        budget: { currency: "XOF", min: parseAmount(values.budgetMin), max: parseAmount(values.budgetMax) },
      });
      router.push(`/delegate/${offer.id}`);
    } catch (error) {
      const byField: OfferErrors = {};
      for (const [field, message] of Object.entries(fieldErrors(error))) {
        const key = API_FIELDS[field];
        if (key) byField[key] = message;
      }
      setErrors(byField);
      setServerError(errorMessage(error));
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <header className={styles.intro}>
        <h1 className={styles.title}>Associez une ou plusieurs tâches</h1>
        <p className={styles.lead}>
          Donnez un nom à votre offre et fixez votre budget. Vous pourrez ensuite y ajouter autant de tâches que nécessaire.
        </p>
      </header>

      <div className={styles.grid}>
        <form onSubmit={handleSubmit} noValidate className={styles.form}>
          <TextField
            label="Nom de l'offre (5 à 120 caractères)"
            name="name"
            placeholder="ex. Conception de site Web"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />
          <TextAreaField
            label="Description (facultative)"
            name="description"
            placeholder="Le contexte de votre projet"
            value={values.description}
            onChange={handleChange}
            error={errors.description}
          />

          <fieldset className={styles.budget}>
            <legend className={styles.legend}>Budget général</legend>
            <div className={styles.budgetGrid}>
              {/* Le contrat impose des montants entiers en XOF : devise fixe. */}
              <div className={styles.currency}>
                <select id="currency" value="XOF" disabled aria-label="Devise">
                  <option value="XOF">XOF</option>
                </select>
              </div>

              <div className={styles.amounts}>
                <TextField
                  label="Budget minimum"
                  name="budgetMin"
                  inputMode="numeric"
                  placeholder="ex. 30000"
                  value={values.budgetMin}
                  onChange={handleChange}
                  error={errors.budgetMin}
                />
                <TextField
                  label="Budget maximum"
                  name="budgetMax"
                  inputMode="numeric"
                  placeholder="ex. 60000"
                  value={values.budgetMax}
                  onChange={handleChange}
                  error={errors.budgetMax}
                />
              </div>
            </div>
          </fieldset>

          <div className={styles.actions}>
            {serverError && (
              <p role="alert" className={formStyles.serverError}>
                {serverError}
              </p>
            )}
            <Button type="submit" disabled={loading}>
              {loading ? "Enregistrement…" : "Ajouter une tâche"}
            </Button>
          </div>
        </form>

        <Image
          src="/illustrations/illus-bureau.jpg"
          alt="Personnage à son bureau qui lève la main, prêt à aider"
          width={1100}
          height={1123}
          priority
          className={styles.illustration}
        />
      </div>
    </div>
  );
}
