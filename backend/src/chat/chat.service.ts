import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { FinanceAgentService } from '../agent/finance-agent.service';

export type ChatResponse = {
  role: 'assistant';
  content: string;
  sessionId: string;
};

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(private readonly financeAgent: FinanceAgentService) {}

  async reply(message: string, sessionId?: string): Promise<ChatResponse> {
    const activeSessionId = sessionId ?? randomUUID();
    this.logger.log(
      `Chat request [session=${activeSessionId}]: "${message}"`,
    );

    try {
      const content = await this.financeAgent.invoke(message, activeSessionId);
      return {
        role: 'assistant',
        content,
        sessionId: activeSessionId,
      };
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'Unknown agent error';
      return {
        role: 'assistant',
        content: `Sorry, I could not process that request. ${detail}`,
        sessionId: activeSessionId,
      };
    }
  }

  streamReply(
    message: string,
    sessionId?: string,
  ): { sessionId: string; stream: AsyncGenerator<string> } {
    const activeSessionId = sessionId ?? randomUUID();
    this.logger.log(
      `Chat stream [session=${activeSessionId}]: "${message}"`,
    );
    const stream = this.financeAgent.stream(message, activeSessionId);

    return { sessionId: activeSessionId, stream };
  }
}
