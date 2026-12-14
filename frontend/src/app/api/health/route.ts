// Route de santé du site (HEALTH_PATH=/api/health dans deploy/deploy.env) :
// le déploiement l'interroge pour savoir si le conteneur est prêt.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" });
}
