
-- Création des schémas
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS offer;

-- Description des schémas
COMMENT ON SCHEMA identity IS 'Schéma contenant les informations des utilisateurs et des profils.';
COMMENT ON SCHEMA offer IS 'Schéma contenant les offres, les tâches et les candidatures.';

-- Fonction de mise à jour automatique de updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Description de la fonction
COMMENT ON FUNCTION public.set_updated_at() IS
'Met automatiquement à jour la colonne updated_at lors de la modification d un enregistrement.';
