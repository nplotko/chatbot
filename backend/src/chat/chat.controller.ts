import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ChatService } from './chat.service';

type ChatRequest = {
  message: string;
  sessionId?: string;
};

@Controller()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('chat')
  async chat(@Body() body: ChatRequest) {
    return this.chatService.reply(body.message, body.sessionId);
  }

  @Post('chat/stream')
  async chatStream(
    @Body() body: ChatRequest,
    @Res() res: Response,
  ): Promise<void> {
    const { sessionId, stream } = this.chatService.streamReply(
      body.message,
      body.sessionId,
    );

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: session\ndata: ${JSON.stringify({ sessionId })}\n\n`);

    try {
      for await (const token of stream) {
        res.write(`event: token\ndata: ${JSON.stringify({ token })}\n\n`);
      }

      res.write(`event: done\ndata: {}\n\n`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Stream failed';
      res.write(`event: error\ndata: ${JSON.stringify({ message })}\n\n`);
    } finally {
      res.end();
    }
  }
}
