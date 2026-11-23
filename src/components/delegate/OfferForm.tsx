"use client";
// ============================================================
// OfferForm.tsx : "Associez une ou plusieurs tâches".
// Le client nomme son offre et fixe un budget (minimum / maximum).
// "Ajouter une tâche" enregistre l'offre puis ouvre l'assistant
// de création de tâche (/delegate/<id de l'offre>).
// ============================================================

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/Button";
import { ChevronDownIcon } from "@/components/Icons";
import { TextField } from "@/components/TextField";
import { api, errorMessage } from "@/lib/api";
import type { Currency } from "@/lib/types";
import { parseAmount, validateOffer, type OfferErrors, type OfferValues } from "@/lib/validation";
import formStyles from "@/components/Form.module.css";
import styles from "./OfferForm.module.css";

const CURRENCIES: Currency[] = ["XOF", "EUR", "USD"];

export function OfferForm() {
  const router = useRouter();
  const [values, setValues] = useState<OfferValues>({ name: "", budgetMin: "", budgetMax: "" });
  const [currency, setCurrency] = useState<Currency>("XOF");
  const [errors, setErrors] = useState<OfferErrors>({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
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
        currency,
        budgetMin: parseAmount(values.budgetMin),
        budgetMax: parseAmount(values.budgetMax),
      });
      router.push(`/delegate/${offer.id}`);
    } catch (error) {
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
            label="Nom de l'offre"
            name="name"
            placeholder="ex. Conception de site Web"
            value={values.name}
            onChange={handleChange}
            error={errors.name}
          />

          {/* fieldset + legend : regroupe des champs sous un même titre (accessibilité) */}
          <fieldset className={styles.budget}>
            <legend className={styles.legend}>Budget général</legend>
            <div className={styles.budgetGrid}>
              {/* Le sélecteur de devise : un <select> natif habillé en pastille sombre */}
              <div className={styles.currency}>
                <label htmlFor="currency" className="sr-only">
                  Devise
                </label>
                <select id="currency" value={currency} onChange={(event) => setCurrency(event.target.value as Currency)}>
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={20} className={styles.currencyArrow} />
              </div>

              <div className={styles.amounts}>
                <TextField
                  label="Budget minimum"
                  name="budgetMin"
                  inputMode="numeric" // clavier numérique sur mobile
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
