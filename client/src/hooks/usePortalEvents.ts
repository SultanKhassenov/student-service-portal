import { useEffect, useState } from 'react';
import type { PortalEvent } from '../types';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';

export function usePortalEvents(enabled: boolean, onEvent: (event: PortalEvent) => void) {
  const [status, setStatus] = useState<ConnectionState>(enabled ? 'connecting' : 'disconnected');

  useEffect(() => {
    if (!enabled) {
      setStatus('disconnected');
      return;
    }

    setStatus('connecting');
    const es = new EventSource('/api/events', { withCredentials: true });

    const handleConnected = () => setStatus('connected');
    const handleDomainEvent = (e: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(e.data) as PortalEvent;
        onEvent(parsed);
      } catch {
        // Ignore malformed frames
      }
    };

    es.addEventListener('connected', handleConnected);
    es.addEventListener('request.created', handleDomainEvent);
    es.addEventListener('request.updated', handleDomainEvent);
    es.addEventListener('request.transitioned', handleDomainEvent);
    es.addEventListener('request.assigned', handleDomainEvent);
    es.addEventListener('comment.added', handleDomainEvent);

    es.onerror = () => {
      setStatus('connecting');
    };

    return () => {
      es.close();
      setStatus('disconnected');
    };
  }, [enabled, onEvent]);

  return status;
}
