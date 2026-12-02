import type { NextConfig } from "next";
import { execFileSync } from "child_process";
import packageJson from "./package.json";

const readCommitSha = () => {
	try {
		return execFileSync("git", ["rev-parse", "--short=7", "HEAD"], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();
	} catch {
		// Building outside a git checkout (e.g. a container or tarball) must not fail.
		return "unknown";
	}
};

const commitSha = process.env.NEXT_PUBLIC_GIT_COMMIT_SHA ?? readCommitSha();

const isDev = process.env.NODE_ENV === "development";

// Static CSP (no nonces, so pages stay statically optimised). Next.js injects
// inline bootstrap scripts, which requires 'unsafe-inline' without nonces.
// Everything else is same-origin: TMDB is only called server-side and posters
// are served through /_next/image.
const contentSecurityPolicy = [
	"default-src 'self'",
	`script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' blob: data: https://image.tmdb.org",
	"font-src 'self' data:",
	`connect-src 'self'${isDev ? " ws: wss:" : ""}`,
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
	{ key: "Content-Security-Policy", value: contentSecurityPolicy },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "X-Frame-Options", value: "DENY" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
	env: {
		NEXT_PUBLIC_APP_VERSION: packageJson.version,
		NEXT_PUBLIC_GIT_COMMIT_SHA: commitSha,
	},
	images: {
		// Posters/backdrops load directly from TMDB's CDN at pre-sized widths
		// (see src/lib/tmdbImageLoader.ts); Vercel Image Optimization is unused.
		loader: "custom",
		loaderFile: "./src/lib/tmdbImageLoader.ts",
	},
	reactStrictMode: true,
	poweredByHeader: false,
	async headers() {
		return [{ source: "/:path*", headers: securityHeaders }];
	},
};

export default nextConfig;
