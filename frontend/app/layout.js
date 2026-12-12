import "./globals.css";

export const metadata = {
  title: "Zoom Workplace | Meetings",
  icons: { icon: "/camera.svg" },
};

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
