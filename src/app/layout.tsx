import type { Metadata } from "next";
import { JetBrains_Mono, Prompt } from "next/font/google";
import "./globals.css";

const prompt = Prompt({
  variable: "--font-prompt",
  subsets: ["latin", "thai"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Pangya Calculator Pro - เครื่องคำนวณปังย่า",
  description:
    "เครื่องคำนวณระยะและองศาปังย่า แบบครบวงจรในภาษาไทย พร้อมเข็มทิศลม อินเทอร์แอคทีฟ Power Bar จุดเล็งบนกรีน และปรับ HWI / ระยะไม้ตามสเตตัสตัวละคร",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${prompt.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-py-ink antialiased">{children}</body>
    </html>
  );
}
