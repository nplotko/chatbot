import { Module } from '@nestjs/common';
import { TransactionsModule } from '../transactions/transactions.module';
import { FinanceToolsService } from './finance-tools.service';

@Module({
  imports: [TransactionsModule],
  providers: [FinanceToolsService],
  exports: [FinanceToolsService],
})
export class FinanceToolsModule {}
