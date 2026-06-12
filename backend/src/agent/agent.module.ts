import { Module } from '@nestjs/common';
import { FinanceToolsModule } from '../finance-tools/finance-tools.module';
import { FinanceAgentService } from './finance-agent.service';

@Module({
  imports: [FinanceToolsModule],
  providers: [FinanceAgentService],
  exports: [FinanceAgentService],
})
export class AgentModule {}
