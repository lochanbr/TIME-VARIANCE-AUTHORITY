import type { Metadata } from "next";
import { GlobalTeamFooter } from "./components/GlobalTeamFooter";
import { RefreshToLoaderGuard } from "./components/navigation/RefreshToLoaderGuard";
import "./globals.css";

export const metadata: Metadata = {
  title: "THE 25TH HOUR",
  description:
    "A quiet pocket of borrowed time curated for deep focus, unhurried craft, and moments that refuse to be rushed.",
};

const REFRESH_TO_ROOT_BOOT_SCRIPT = `
(function(){
  try {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "reload") {
      var p = new URLSearchParams(window.location.search);
      if (!p.has("orient_preview") && !p.has("orient_time")) {
        sessionStorage.removeItem("tva_intro_done");
        sessionStorage.removeItem("tva_return_to_homepage");
        if (window.location.pathname !== "/" || p.has("stage")) {
          window.location.replace("/");
        }
      }
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: REFRESH_TO_ROOT_BOOT_SCRIPT }} />
        <link
          href="https://fonts.googleapis.com/css2?family=Wix+Madefor+Display:wght@500;600;700&family=Instrument+Sans:wght@400;500;600&family=Spline+Sans+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-surface text-on-surface font-body antialiased selection:bg-primary selection:text-on-primary overflow-x-hidden">
        <RefreshToLoaderGuard />
        {children}
        <GlobalTeamFooter />
      </body>
    </html>
  );
}
