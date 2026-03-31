import { AuthProvider } from '../context/AuthContext';
import './globals.css';

export const metadata = {
  title: 'SHIMS - Self-Healing Incident Management',
  description: 'Intelligent IT Operations platform with automated incident detection and self-healing capabilities',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🔧</text></svg>" />
      </head>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
