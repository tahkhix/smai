import { Outlet, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import SecurityOverlay from "@/components/SecurityOverlay";
import AnnouncementBanner from "@/components/AnnouncementBanner";


import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0f172a] px-4">
      <div className="max-w-md text-center text-white">
        <h1 className="text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-white/50">
          The page you're looking for doesn't exist.
        </p>
        <div className="mt-6">
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "SecretGPV – Private Photo Sharing Vault" },
      {
        name: "description",
        content:
          "SecretGPV is an ultra-secure private photo sharing platform. Share photos via QR code with PIN protection, expiry timer, and self-destruct view limits.",
      },
      { name: "author", content: "SecretGPV Team" },
      { property: "og:title", content: "SecretGPV – Private Photo Sharing Vault" },
      {
        property: "og:description",
        content: "Share private photos securely with PIN, QR code, expiry & self-destruct features.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@SecretGPV" },
      { name: "twitter:title", content: "SecretGPV – Private Photo Sharing Vault" },
      { name: "description", content: "SecretGPV is a full-stack system for plan activation via manual payment and admin approval." },
      { property: "og:description", content: "SecretGPV is a full-stack system for plan activation via manual payment and admin approval." },
      { name: "twitter:description", content: "SecretGPV is a full-stack system for plan activation via manual payment and admin approval." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/ee9b00fd-7b06-4cac-aeed-08b243efbc7d/id-preview-7ac6c124--21704e1b-56db-4b29-8256-a8a852c2a781.lovable.app-1776567788468.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/ee9b00fd-7b06-4cac-aeed-08b243efbc7d/id-preview-7ac6c124--21704e1b-56db-4b29-8256-a8a852c2a781.lovable.app-1776567788468.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "icon",
        href: "https://res.cloudinary.com/dutt5ibzr/image/upload/v1776319866/sjhtqk4hu71qdrucjxhx.png",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <SecurityOverlay />
          <AnnouncementBanner />
          
          <Outlet />
          <Toaster />
          <Sonner position="top-center" />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
