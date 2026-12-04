import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { MovieProvider } from "./context/MovieContext";
import { Navigation } from "@/components/Navigation";
import { Toaster } from "@/components/ui/toaster";
import { AppVersion } from "@/components/AppVersion";

// Self-hosted at build time by next/font, so the same-origin CSP still holds.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({
	subsets: ["latin"],
	variable: "--font-fraunces",
	display: "swap",
	axes: ["opsz", "SOFT"],
});

export const metadata: Metadata = {
	title: {
		default: "Media Tracker",
		template: "%s · Media Tracker",
	},
	description:
		"Your personal movie and TV series tracker",
	applicationName: "Media Tracker",
	// iOS home-screen web app. An opaque status bar makes iOS place the app
	// below the status bar / Dynamic Island itself, instead of relying on
	// env(safe-area-inset-top), which some iOS builds report as 0 in
	// standalone mode (leaving the header under the island).
	appleWebApp: {
		capable: true,
		title: "Media Tracker",
		statusBarStyle: "black",
	},
	formatDetection: { telephone: false },
	// Older iOS (< 16.4) only enters standalone mode with the legacy Apple tag.
	other: { "apple-mobile-web-app-capable": "yes" },
	icons: {
		icon: [
			{ url: "/favicon/favicon.ico" },
			{ url: "/favicon/favicon.svg", type: "image/svg+xml" },
			{ url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
		],
		apple: [{ url: "/favicon/apple-touch-icon.png", sizes: "180x180" }],
	},
};

export const viewport: Viewport = {
	themeColor: "#0d0c0b",
	colorScheme: "dark",
	viewportFit: "cover",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
			<body>
				<a href="#main" className="skip-link">
					Skip to content
				</a>
				<MovieProvider>
					<Navigation />
					<main id="main" className="app-main">
						{children}
					</main>
					<Toaster />
					<AppVersion />
				</MovieProvider>
			</body>
		</html>
	);
}
