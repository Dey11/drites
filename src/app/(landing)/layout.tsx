import Footer from "@/components/footer";
import Header from "@/components/header";

import "../globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`text-brand-text tracking-wide antialiased`}>
      <Header />
      <main className="mx-auto">{children}</main>
      <Footer />
    </div>
  );
}
