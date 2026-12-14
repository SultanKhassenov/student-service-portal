import type { Response } from 'express';
import type { Role } from '../domain/types.js';

export interface PortalEvent {
  type: 'request.created' | 'request.updated' | 'request.transitioned' | 'request.assigned' | 'comment.added';
  requestId: number;
  studentId: number;
  payload: Record<string, unknown>;
  timestamp: string;
}

interface Subscriber {
  id: number;
  userId: number;
  role: Role;
  res: Response;
}

export class EventBus {
  private subscribers = new Map<number, Subscriber>();
  private nextId = 1;

  subscribe(userId: number, role: Role, res: Response): () => void {
    const id = this.nextId++;
    this.subscribers.set(id, { id, userId, role, res });

    res.write(`event: connected\ndata: ${JSON.stringify({ subscriberId: id, timestamp: new Date().toISOString() })}\n\n`);

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      }
    }, 25000);

    return () => {
      clearInterval(heartbeat);
      this.subscribers.delete(id);
    };
  }

  publish(event: PortalEvent): void {
    const frame = `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
    for (const sub of this.subscribers.values()) {
      // Students only receive events for their own requests; advisors & admins see all.
      if (sub.role === 'student' && sub.userId !== event.studentId) {
        continue;
      }
      if (!sub.res.writableEnded) {
        sub.res.write(frame);
      }
    }
  }

  getSubscriberCount(): number {
    return this.subscribers.size;
  }

  closeAll(): void {
    for (const sub of this.subscribers.values()) {
      if (!sub.res.writableEnded) {
        sub.res.end();
      }
    }
    this.subscribers.clear();
  }
}
