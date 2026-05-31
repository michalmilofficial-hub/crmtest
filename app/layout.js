import "./globals.css";

export const metadata = {
  title: "Apliko CRM",
  description: "Prosty system CRM po polsku",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}
