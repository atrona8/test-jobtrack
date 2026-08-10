"use client";

import dynamic from "next/dynamic";
import "swagger-ui-react/swagger-ui.css";

// swagger-ui-react touches `window` at import time — must never run during
// SSR/build (`next build` would fail otherwise).
const SwaggerUI = dynamic(() => import("swagger-ui-react"), { ssr: false });

export default function SwaggerUiClient() {
  return <SwaggerUI url="/openapi.yaml" />;
}
