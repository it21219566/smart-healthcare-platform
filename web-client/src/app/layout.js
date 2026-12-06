import { Plus_Jakarta_Sans, Newsreader } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata = {
  title: "SmartHealth.lk | Clinical Telemedicine Portal",
  description:
    "Verified Sri Lankan specialist consultations, digital prescriptions, and secure appointment booking.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-[#F6F8F7] text-[#102421] antialiased selection:bg-[#0D6E63]/15 selection:text-[#102421]">
        {children}
      </body>
    </html>
  );
}