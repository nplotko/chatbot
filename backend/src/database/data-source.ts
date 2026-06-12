import 'dotenv/config';
import { DataSource } from 'typeorm';
import { Transaction } from '../transactions/transaction.entity';

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Transaction],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
