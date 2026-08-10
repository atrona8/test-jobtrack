import styles from "./api-docs.module.css";
import SwaggerUiClient from "./SwaggerUiClient";

// Spec source: public/openapi.yaml — fusion des 5 contrats OpenAPI écrits
// par mission (kitty-specs/*/contracts/*-api.yaml), vérifiée contre
// l'implémentation réelle au moment de la fusion (voir description du
// document lui-même).
export default function ApiDocsPage() {
  return (
    <main className={styles.page}>
      <SwaggerUiClient />
    </main>
  );
}
