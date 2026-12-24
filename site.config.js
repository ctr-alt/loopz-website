/**
 * LOOPZ website configuration.
 *
 * Official v1.5.0 release metadata. The APK download button is enabled and
 * points to the verified GitHub Releases asset below.
 */
window.LOOPZ_CONFIG = {
  apkUrl: "https://github.com/ctr-alt/loopz-website/releases/download/v1.5.0/LOOPZ-1.5.0.apk",
  apkFileSize: "13.45 MB",
  releaseDate: "2026-12-24",
  minAndroidVersion: "Android 7.0+",
  sha256: "b92bec186d31d2152c4c4926f2f070f2fd35c027367f2f0601277f5dc8088563",
  supportEmail: "REPLACE_WITH_OFFICIAL_SUPPORT_EMAIL",
  version: "1.5.0",
  // LOOPZ stats/reviews backend (Cloudflare Worker base URL, no trailing slash).
  // Example: "https://loopz-stats.<your-subdomain>.workers.dev"
  statsApiBase: "REPLACE_WITH_LOOPZ_STATS_WORKER_URL",
  // Cloudflare Turnstile site key (public). Leave placeholder to hide the widget.
  turnstileSiteKey: "REPLACE_WITH_TURNSTILE_SITE_KEY"
};
