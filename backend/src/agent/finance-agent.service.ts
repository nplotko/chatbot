import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ChatAnthropic } from '@langchain/anthropic';
import {
  AIMessage,
  AIMessageChunk,
  BaseMessage,
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import {
  END,
  MemorySaver,
  MessagesAnnotation,
  START,
  StateGraph,
} from '@langchain/langgraph';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ToolNode, toolsCondition } = require('@langchain/langgraph/prebuilt') as {
  ToolNode: new (tools: unknown[]) => unknown;
  toolsCondition: (state: typeof MessagesAnnotation.State) => string;
};
import { FinanceToolsService } from '../finance-tools/finance-tools.service';
import { buildSystemPrompt } from './system-prompt';

function extractTextContent(message: BaseMessage): string {
  const content = message.content;

  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((block) =>
        typeof block === 'string' ? block : 'text' in block ? String(block.text) : '',
      )
      .join('');
  }

  return String(content ?? '');
}

function isAssistantResponse(message: BaseMessage): message is AIMessage | AIMessageChunk {
  if (ToolMessage.isInstance(message)) {
    return false;
  }

  if (!AIMessage.isInstance(message) && !AIMessageChunk.isInstance(message)) {
    return false;
  }

  if (message.tool_calls?.length) {
    return false;
  }

  if (
    'tool_call_chunks' in message &&
    Array.isArray(message.tool_call_chunks) &&
    message.tool_call_chunks.length > 0
  ) {
    return false;
  }

  return true;
}

function extractFinalAssistantReply(messages: BaseMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (isAssistantResponse(message)) {
      const text = extractTextContent(message).trim();
      if (text) {
        return text;
      }
    }
  }

  throw new Error('Agent did not produce a final response');
}

@Injectable()
export class FinanceAgentService implements OnModuleInit {
  private readonly logger = new Logger(FinanceAgentService.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private graph: any;
  private readonly checkpointer = new MemorySaver();

  constructor(
    private readonly configService: ConfigService,
    private readonly financeToolsService: FinanceToolsService,
  ) {}

  onModuleInit() {
    const tools = this.financeToolsService.getTools();
    const model = new ChatAnthropic({
      model: 'claude-sonnet-4-6',
      apiKey: this.configService.get<string>('ANTHROPIC_API_KEY'),
      temperature: 0,
    }).bindTools(tools);

    const toolNode = new ToolNode(tools);

    const callModel = async (state: typeof MessagesAnnotation.State) => {
      const response = await model.invoke([
        new SystemMessage(buildSystemPrompt()),
        ...state.messages,
      ]);

      if (response.tool_calls?.length) {
        this.logger.log(
          `Agent tool requests: ${JSON.stringify(
            response.tool_calls.map((toolCall) => ({
              name: toolCall.name,
              args: toolCall.args,
            })),
          )}`,
        );
      } else {
        this.logger.log(
          `Agent final response: ${extractTextContent(response).slice(0, 300)}`,
        );
      }

      return { messages: [response] };
    };

    const runTools = async (state: typeof MessagesAnnotation.State) => {
      const result = (await (toolNode as { invoke: (s: unknown) => Promise<unknown> }).invoke(
        state,
      )) as { messages: BaseMessage[] };

      for (const message of result.messages) {
        if (ToolMessage.isInstance(message)) {
          this.logger.log(
            `Tool message [${message.name}]: ${extractTextContent(message)}`,
          );
        }
      }

      return result;
    };

    this.graph = new StateGraph(MessagesAnnotation)
      .addNode('agent', callModel)
      .addNode('tools', runTools as never)
      .addEdge(START, 'agent')
      .addConditionalEdges('agent', toolsCondition, {
        tools: 'tools',
        [END]: END,
      })
      .addEdge('tools', 'agent')
      .compile({ checkpointer: this.checkpointer });
  }

  async invoke(message: string, sessionId: string): Promise<string> {
    this.logger.log(`Invoke [session=${sessionId}]: "${message}"`);

    const result = (await this.graph.invoke(
      { messages: [new HumanMessage(message)] },
      { configurable: { thread_id: sessionId } },
    )) as { messages: BaseMessage[] };

    return extractFinalAssistantReply(result.messages);
  }

  async *stream(message: string, sessionId: string): AsyncGenerator<string> {
    this.logger.log(`Stream [session=${sessionId}]: "${message}"`);

    const stream = await this.graph.stream(
      { messages: [new HumanMessage(message)] },
      {
        configurable: { thread_id: sessionId },
        streamMode: 'updates',
      },
    );

    let previousText = '';

    for await (const update of stream) {
      const agentUpdate = (update as { agent?: { messages?: BaseMessage[] } }).agent;
      if (!agentUpdate?.messages?.length) {
        continue;
      }

      const lastMessage = agentUpdate.messages[agentUpdate.messages.length - 1];
      if (!isAssistantResponse(lastMessage)) {
        previousText = '';
        continue;
      }

      const text = extractTextContent(lastMessage);
      const delta = text.slice(previousText.length);
      previousText = text;

      if (delta) {
        yield delta;
      }
    }
  }
}
