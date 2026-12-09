import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Sin caché incremental: la app no usa ISR ni revalidate.
export default defineCloudflareConfig();
