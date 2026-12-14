// ============================================================
// Page d'accueil "/" (maquette "Frame 449").
// Composant serveur : pas d'état ni de clic à gérer ici, Next peut
// donc fabriquer le HTML à l'avance (page rapide, bien lue par Google).
// Seul le carrousel des témoignages a besoin du navigateur (Testimonials).
// ============================================================

import Image from "next/image";
import { ButtonLink } from "@/components/Button";
import { BoltIcon, CheckIcon, KeyIcon } from "@/components/Icons";
import { Testimonials } from "@/components/Testimonials";
import styles from "./home.module.css";

const PARTNERS = [
  { src: "/images/partenaires/seme-city.png", alt: "Sèmè City", width: 652, height: 132 },
  { src: "/images/partenaires/google.png", alt: "Google", width: 356, height: 120 },
  { src: "/images/partenaires/amazon.png", alt: "Amazon", width: 400, height: 168 },
  { src: "/images/partenaires/mtn.png", alt: "MTN", width: 316, height: 176 },
  {
    src: "/images/partenaires/gouv-benin.png",
    alt: "Ministère de l'Enseignement supérieur et de la Recherche scientifique du Bénin",
    width: 512,
    height: 164,
  },
];

const LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Adipiscing at convallis justo, pellentesque aliquet.";

// Les 3 avantages de "Pourquoi TaskD" : icône, couleur de la pastille, titre, texte.
const BENEFITS = [
  { icon: <CheckIcon size={14} />, color: "#eb4335", title: "Qualité de travail", text: LOREM },
  { icon: <BoltIcon size={14} />, color: "#fab917", title: "Optimiser vos tâches", text: LOREM },
  { icon: <KeyIcon size={14} />, color: "#58b95a", title: "Transaction sécurisée", text: LOREM },
];

const PRO_POINTS = [
  "Trouvez des collaborateurs facilement",
  "Gagnez en expérience et en réflexe sur les tâches qui vous sont confiées",
  "Restez productif",
  "Économisez votre énergie et gagnez en finance comme vous voulez",
];

export default function HomePage() {
  return (
    <>
      {/* 1. Bandeau d'accueil : photo + titre + 2 boutons */}
      <section className="container">
        <div className={styles.hero}>
          {/* fill = l'image remplit son parent ; sizes aide Next à choisir la bonne taille */}
          <Image src="/images/accueil/hero.jpg" alt="" fill priority sizes="(max-width: 1248px) 100vw, 1200px" className={styles.heroImage} />
          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>Déléguez facilement les tâches n&apos;importe quand et n&apos;importe où</h1>
            <p className={styles.heroLead}>Soyez moins acculés par vos tâches !</p>
            <div className={styles.heroActions}>
              <ButtonLink href="/delegate" size="sm">
                Déléguer une tâche
              </ButtonLink>
              <ButtonLink href="/tasks" size="sm" variant="ghostLight">
                Trouver une tâche
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Partenaires */}
      <section className={`container ${styles.partners}`} aria-label="Nos partenaires">
        <span className={styles.partnersLabel}>Accompagné par</span>
        <ul className={styles.partnerList}>
          {PARTNERS.map((partner) => (
            <li key={partner.alt}>
              <Image src={partner.src} alt={partner.alt} width={partner.width} height={partner.height} className={styles.partnerLogo} />
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Pourquoi TaskD — id="pourquoi" : cible du lien "Pourquoi TaskD" du menu */}
      <section id="pourquoi" className={`container ${styles.why}`}>
        <div className={styles.whyCard}>
          <h2 className={styles.sectionTitle}>Pourquoi TaskD vous sera t-il bénéfique ?</h2>
          <ul className={styles.benefits}>
            {BENEFITS.map((benefit) => (
              <li key={benefit.title} className={styles.benefit}>
                <span className={styles.benefitIcon} style={{ background: benefit.color }}>
                  {benefit.icon}
                </span>
                <div>
                  <h3 className={styles.benefitTitle}>{benefit.title}</h3>
                  <p className={styles.benefitText}>{benefit.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <Image
          src="/illustrations/illus-chaise.jpg"
          alt="Personnage assis dans un fauteuil jaune, travaillant sur un ordinateur portable"
          width={869}
          height={1000}
          className={styles.whyImage}
        />
      </section>

      {/* 4. Bannière "Donnez des tâches" sur photo sombre */}
      <section className="container">
        <div className={styles.banner}>
          <Image src="/images/accueil/banniere-deleguer.jpg" alt="" fill sizes="(max-width: 1248px) 100vw, 1200px" className={styles.bannerImage} />
          <div className={styles.bannerContent}>
            <h2 className={styles.bannerTitle}>Donnez des tâches et gagnez en temps et en productivité</h2>
            <ButtonLink href="/delegate" className={styles.bannerButton}>
              Déléguer une tâche
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* 5. Faites partie des professionnels */}
      <section className={`container ${styles.pro}`}>
        <Image
          src="/images/accueil/pro-sollicite.jpg"
          alt="Professionnel souriant, poings levés devant son ordinateur"
          width={1000}
          height={667}
          className={styles.proImage}
        />
        <div>
          <h2 className={styles.sectionTitle}>Faites partie des professionels les plus sollicités</h2>
          <p className={styles.proLead}>
            Recevez des tâches rapides à réaliser et gagnez en ressources financières autant que vous voulez
          </p>
          <ul className={styles.checklist}>
            {PRO_POINTS.map((point) => (
              <li key={point}>
                <CheckIcon size={20} className={styles.check} />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Encadré "Relevez les défis" */}
      <section className="container">
        <div className={styles.challenge}>
          <h2 className={styles.challengeTitle}>Relevez les défis et surpasser vous en compétences</h2>
          <ButtonLink href="/tasks">Trouver une tâche</ButtonLink>
        </div>
      </section>

      {/* 7. Témoignages */}
      <section className={`container ${styles.testimonials}`}>
        <Testimonials />
      </section>
    </>
  );
}
