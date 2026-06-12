import 'dotenv/config';
import { faker } from '@faker-js/faker';
import dataSource from '../database/data-source';
import { Transaction } from '../transactions/transaction.entity';

const CATEGORIES = {
  restaurants: 'Restaurants',
  groceries: 'Groceries',
  rent: 'Rent',
  utilities: 'Utilities',
  transportation: 'Transportation',
  shopping: 'Shopping',
  entertainment: 'Entertainment',
  travel: 'Travel',
  subscriptions: 'Subscriptions',
  health: 'Health',
  income: 'Income',
} as const;

const ACCOUNTS = ['Checking', 'Credit Card', 'Savings'] as const;

type SeedTransaction = {
  date: string;
  merchant: string;
  amount: number;
  category: string;
  account: string;
  description: string | null;
};

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function randomBetween(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function pickAccount(): string {
  return faker.helpers.arrayElement([...ACCOUNTS]);
}

function generateRecurringTransactions(sixMonthsAgo: Date): SeedTransaction[] {
  const transactions: SeedTransaction[] = [];
  const rentAmount = -2050;

  for (let month = 0; month < 6; month++) {
    const monthDate = addMonths(startOfMonth(sixMonthsAgo), month);

    transactions.push({
      date: formatDate(monthDate),
      merchant: 'Landlord - Oak Street Apartments',
      amount: rentAmount,
      category: CATEGORIES.rent,
      account: 'Checking',
      description: 'Monthly rent payment',
    });

    const spotifyDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 3);
    transactions.push({
      date: formatDate(spotifyDate),
      merchant: 'Spotify',
      amount: -10.99,
      category: CATEGORIES.subscriptions,
      account: 'Credit Card',
      description: 'Spotify Premium',
    });

    const netflixDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 5);
    transactions.push({
      date: formatDate(netflixDate),
      merchant: 'Netflix',
      amount: -15.49,
      category: CATEGORIES.subscriptions,
      account: 'Credit Card',
      description: 'Netflix Standard',
    });

    const gymDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 8);
    transactions.push({
      date: formatDate(gymDate),
      merchant: 'FitLife Gym',
      amount: -49.99,
      category: CATEGORIES.health,
      account: 'Checking',
      description: 'Gym membership',
    });

    const phoneDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 12);
    transactions.push({
      date: formatDate(phoneDate),
      merchant: 'Verizon Wireless',
      amount: -85,
      category: CATEGORIES.utilities,
      account: 'Checking',
      description: 'Phone bill',
    });

    const electricDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 18);
    transactions.push({
      date: formatDate(electricDate),
      merchant: 'Pacific Gas & Electric',
      amount: -randomBetween(90, 130),
      category: CATEGORIES.utilities,
      account: 'Checking',
      description: 'Electric bill',
    });
  }

  const paycheckAmount = 2850;
  let paycheckDate = new Date(sixMonthsAgo);
  paycheckDate.setDate(paycheckDate.getDate() + (15 - paycheckDate.getDate() % 14));

  while (paycheckDate <= new Date()) {
    transactions.push({
      date: formatDate(paycheckDate),
      merchant: 'Acme Corp Payroll',
      amount: paycheckAmount,
      category: CATEGORIES.income,
      account: 'Checking',
      description: 'Biweekly paycheck',
    });
    paycheckDate = new Date(paycheckDate);
    paycheckDate.setDate(paycheckDate.getDate() + 14);
  }

  return transactions;
}

function generateVariableTransactions(
  sixMonthsAgo: Date,
  targetCount: number,
): SeedTransaction[] {
  const transactions: SeedTransaction[] = [];
  const today = new Date();

  const restaurantMerchants = [
    'Chipotle',
    'Sweetgreen',
    'Local Bistro',
    'Starbucks',
    'Panera Bread',
    'Thai Garden',
    'Pizza Hut',
    'Olive Garden',
    'Shake Shack',
    'Dunkin',
  ];

  const groceryMerchants = [
    'Whole Foods',
    'Trader Joes',
    'Safeway',
    'Costco',
    'Target Grocery',
  ];

  const transportMerchants = [
    'Shell Gas',
    'Chevron',
    'Uber',
    'Lyft',
    'Metro Transit',
    'BP Gas',
  ];

  const shoppingMerchants = [
    'Amazon',
    'Target',
    'Best Buy',
    'Nordstrom',
    'IKEA',
    'Home Depot',
  ];

  const entertainmentMerchants = [
    'AMC Theaters',
    'Ticketmaster',
    'Steam',
    'Bowling Alley',
    'Spotify Events',
  ];

  const healthMerchants = [
    'CVS Pharmacy',
    'Walgreens',
    'Kaiser Permanente',
    'Dentist Office',
  ];

  const subscriptionMerchants = [
    { merchant: 'Apple iCloud', amount: -2.99 },
    { merchant: 'New York Times', amount: -17 },
    { merchant: 'Adobe Creative Cloud', amount: -54.99 },
    { merchant: 'Disney+', amount: -13.99 },
  ];

  while (transactions.length < targetCount) {
    const daysOffset = faker.number.int({
      min: 0,
      max: Math.floor((today.getTime() - sixMonthsAgo.getTime()) / (1000 * 60 * 60 * 24)),
    });
    const date = new Date(sixMonthsAgo);
    date.setDate(date.getDate() + daysOffset);
    const dateStr = formatDate(date);

    const roll = faker.number.int({ min: 1, max: 100 });

    if (roll <= 25) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(restaurantMerchants),
        amount: -randomBetween(12, 85),
        category: CATEGORIES.restaurants,
        account: pickAccount(),
        description: faker.helpers.arrayElement([
          'Lunch',
          'Dinner with friends',
          'Coffee run',
          'Takeout',
          null,
        ]),
      });
    } else if (roll <= 40) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(groceryMerchants),
        amount: -randomBetween(40, 120),
        category: CATEGORIES.groceries,
        account: pickAccount(),
        description: 'Weekly groceries',
      });
    } else if (roll <= 52) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(transportMerchants),
        amount: -randomBetween(5, 60),
        category: CATEGORIES.transportation,
        account: pickAccount(),
        description: faker.helpers.arrayElement(['Gas', 'Ride share', 'Transit pass', null]),
      });
    } else if (roll <= 64) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(shoppingMerchants),
        amount: -randomBetween(15, 200),
        category: CATEGORIES.shopping,
        account: pickAccount(),
        description: faker.commerce.productName(),
      });
    } else if (roll <= 72) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(entertainmentMerchants),
        amount: -randomBetween(10, 150),
        category: CATEGORIES.entertainment,
        account: pickAccount(),
        description: faker.helpers.arrayElement(['Movie tickets', 'Concert', 'Games', null]),
      });
    } else if (roll <= 78) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement(healthMerchants),
        amount: -randomBetween(10, 80),
        category: CATEGORIES.health,
        account: pickAccount(),
        description: faker.helpers.arrayElement(['Prescription', 'Copay', 'Dental cleaning', null]),
      });
    } else if (roll <= 83) {
      const sub = faker.helpers.arrayElement(subscriptionMerchants);
      transactions.push({
        date: dateStr,
        merchant: sub.merchant,
        amount: sub.amount,
        category: CATEGORIES.subscriptions,
        account: 'Credit Card',
        description: 'Monthly subscription',
      });
    } else if (roll <= 88 && transactions.filter((t) => t.category === CATEGORIES.travel).length < 8) {
      transactions.push({
        date: dateStr,
        merchant: faker.helpers.arrayElement([
          'United Airlines',
          'Marriott Hotels',
          'Expedia',
          'Hertz',
          'Airbnb',
        ]),
        amount: -randomBetween(150, 800),
        category: CATEGORIES.travel,
        account: pickAccount(),
        description: faker.helpers.arrayElement(['Flight', 'Hotel', 'Car rental', 'Vacation']),
      });
    }
  }

  return transactions;
}

async function seed() {
  faker.seed(42);

  await dataSource.initialize();
  const repo = dataSource.getRepository(Transaction);

  await repo.clear();

  const today = new Date();
  const sixMonthsAgo = addMonths(today, -6);

  const recurring = generateRecurringTransactions(sixMonthsAgo);
  const variableTarget = 200 - recurring.length;
  const variable = generateVariableTransactions(sixMonthsAgo, variableTarget);

  const allTransactions = [...recurring, ...variable].map((tx) => ({
    ...tx,
    amount: tx.amount.toFixed(2),
  }));

  await repo.insert(allTransactions);

  console.log(`Seeded ${allTransactions.length} transactions`);
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
