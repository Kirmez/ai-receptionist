import type { Metadata } from "next";
import { SITE_URL } from "@/constants/site";

/** How every English page looks when its link is shared. */
export const metadata: Metadata = {
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${SITE_URL}/en`,
    siteName: "AIrila",
    title: "AI Receptionist for Aesthetic Clinics | AIrila",
    description:
      "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your Google Calendar, 24 hours a day.",
    images: [
      {
        url: "/images/og-cover-en.png",
        width: 1200,
        height: 630,
        alt: "AIrila — AI receptionist for aesthetic clinics",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Receptionist for Aesthetic Clinics | AIrila",
    description:
      "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your Google Calendar, 24 hours a day.",
    images: ["/images/og-cover-en.png"],
  },
};

export default function EnglishLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
