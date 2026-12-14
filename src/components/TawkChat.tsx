import { useEffect } from 'react';
import { useRouterState } from '@tanstack/react-router';

type TawkApi = {
  autoStart?: boolean;
  onLoad?: () => void;
  start?: (options?: { showWidget: boolean }) => void;
  shutdown?: () => void;
  hideWidget?: () => void;
};

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
  }
}

export function isChatPage(pathname: string) {
  return ['/', '/about', '/services', '/contact', '/quote', '/track'].includes(pathname);
}

export function TawkChat() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    const allowed = isChatPage(pathname);
    const api = window.Tawk_API;
    if (!allowed) {
      api?.hideWidget?.();
      api?.shutdown?.();
      return;
    }

    window.Tawk_API = api ?? {};
    window.Tawk_API.autoStart = false;
    window.Tawk_API.onLoad = () => {
      if (isChatPage(window.location.pathname)) {
        window.Tawk_API?.start?.({ showWidget: true });
      } else {
        window.Tawk_API?.hideWidget?.();
        window.Tawk_API?.shutdown?.();
      }
    };

    if (document.getElementById('company-tawk-chat')) {
      window.Tawk_API.start?.({ showWidget: true });
      return;
    }

    window.Tawk_LoadStart = new Date();
    const script = document.createElement('script');
    script.id = 'company-tawk-chat';
    script.async = true;
    script.src = 'https://embed.tawk.to/6b202fa4e4485743c11abb37/1k9qrk7o3';
    script.charset = 'UTF-8';
    // The supplied embed endpoint does not send CORS headers; use a classic script.
    document.body.appendChild(script);
  }, [pathname]);

  return null;
}