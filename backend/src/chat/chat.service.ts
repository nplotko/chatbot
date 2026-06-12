import { Injectable } from '@nestjs/common';

@Injectable()
export class ChatService {
  reply(_message: string) {
    return {
      role: 'assistant' as const,
      content: 'Test complete',
    };
  }
}
