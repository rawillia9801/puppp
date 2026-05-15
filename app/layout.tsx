import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Southwest Virginia Chihuahua | My Puppy Portal",
  description: "A private premium puppy journey portal for Southwest Virginia Chihuahua families."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
