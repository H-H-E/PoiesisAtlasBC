import "katex/dist/katex.min.css";
import "./style.css";
export const metadata = {
  title: "Poiesis Atlas · BC Curriculum",
  description:
    "K–12 teaching notes, interactive maths lessons and printable practice.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>{children}</body>
    </html>
  );
}
