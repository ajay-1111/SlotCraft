import Launch from "./launch";
import "./globals.css";
export const metadata = {
  applicationName: "SlotCraft",
  title: "SlotCraft · Your time. Your town. Sorted.",
  description: "Follow your favourite activities and hear when plans change.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/slotcraft-64.png", apple: "/slotcraft-apple.png" },
  robots: { index: false, follow: false },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#511749",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body><Launch/>{children}</body>
    </html>
  );
}
