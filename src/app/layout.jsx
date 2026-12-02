import 'bootstrap/dist/css/bootstrap.min.css';
import './globals.css';
import { Providers } from './providers';

export const metadata = {
  title: 'was-at',
  description: 'Track visits to your places, logged automatically from iOS Shortcuts.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

// Set the Bootstrap theme before first paint so dark mode doesn't flash.
const themeScript = `try{var t=localStorage.getItem('vt-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-bs-theme',t)}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
