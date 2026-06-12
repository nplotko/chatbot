import { Body, Controller, Post } from '@nestjs/common';
import { ChatService } from './chat.service';

type ChatRequest = {
  message: string;
};

type ChatResponse = {
  role: 'assistant';
  content: string;
};

@Controller()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('chat')
  chat(@Body() body: ChatRequest): ChatResponse {
    return this.chatService.reply(body.message);
  }
}
