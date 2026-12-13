import "./style.css";
export const metadata = {
  title: "Poiesis Atlas · BC Mathematics",
  description: "Fraction teaching notes and printable practice for grades 6–8.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>{children}</body>
    </html>
  );
}
