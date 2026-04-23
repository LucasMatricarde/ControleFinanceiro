import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('dashboard figma layout contract', () => {
  it('keeps the shell sized for the figma node 1:540 frame', () => {
    const shell = read('./src/app/core/layout/shell/shell.component.ts');

    expect(shell).toContain('bg-[#e8e8e8]');
    expect(shell).toContain('max-w-[1440px]');
    expect(shell).toContain('max-h-[960px]');
    expect(shell).toContain('rounded-[30px]');
    expect(shell).toContain('Wealth Wave');
    expect(shell).toContain('Wallet');
    expect(shell).toContain('<app-sidebar class="h-full self-stretch" (logout)="onLogout()" />');
  });

  it('stretches the figma sidebar and makes cards the second navigation item', () => {
    const sidebar = read('./src/app/core/layout/sidebar/sidebar.component.ts');

    expect(sidebar).toContain('w-[80px]');
    expect(sidebar).toContain('h-full');
    expect(sidebar).toContain('flex-1 flex-col');
    expect(sidebar).toContain('mt-auto');
    expect(sidebar).toContain("w-[3px] h-[32px]");

    const dashboardIndex = sidebar.indexOf("route: '/dashboard'");
    const cardsIndex = sidebar.indexOf("route: '/cards'");
    const transactionsIndex = sidebar.indexOf("route: '/transactions'");
    expect(dashboardIndex).toBeGreaterThan(-1);
    expect(cardsIndex).toBeGreaterThan(dashboardIndex);
    expect(transactionsIndex).toBeGreaterThan(cardsIndex);
  });

  it('uses the desktop dashboard rail from the figma frame', () => {
    const dashboard = read('./src/app/features/dashboard/dashboard.component.ts');

    expect(dashboard).toContain('grid-cols-[minmax(0,798px)_minmax(410px,482px)]');
    expect(dashboard).toContain('grid-rows-[244px_minmax(0,1fr)]');
    expect(dashboard).toContain('min-w-[1304px]');
    expect(dashboard).toContain('My cards');
    expect(dashboard).toContain('My expenses');
    expect(dashboard).toContain('Transactions');
    expect(dashboard).toContain('Invoices');
    expect(dashboard).toContain('relative w-[258px] h-[171px]');
    expect(dashboard).toContain('absolute bottom-0 left-0 right-0 h-[48px]');
    expect(dashboard).toContain('$8 000');
    expect(dashboard).toContain('placeholderTransactions');
    expect(dashboard).toContain('placeholderInvoices');
    expect(dashboard).not.toContain('Financial goals');
    expect(dashboard).not.toContain('Daily transactions limit');
    expect(dashboard).not.toContain('w-[294px] h-[362px]');
    expect(dashboard).not.toContain('w-[613px] h-[362px]');
    expect(dashboard).not.toContain('w-[508px] h-[348px]');
    expect(dashboard).not.toContain('h-[632px]');
  });
});

describe('cards figma layout contract', () => {
  it('uses the 1920 card dashboard structure from figma node 1:539', () => {
    const cards = read('./src/app/features/cards/cards.component.ts');

    expect(cards).toContain(':host { display: block; height: 100%; }');
    expect(cards).toContain('grid-cols-[minmax(0,1fr)_410px]');
    expect(cards).toContain('grid-rows-[360px_minmax(0,1fr)]');
    expect(cards).toContain('relative w-[258px] h-[171px]');
    expect(cards).toContain('absolute inset-0 pointer-events-none');
    expect(cards).toContain('bg-[#8b85c1]');
    expect(cards).toContain('bg-[#a4adff]');
    expect(cards).toContain('bg-[#d1b1c8]');
    expect(cards).toContain('My cards');
    expect(cards).toContain('My expenses');
    expect(cards).toContain('Transactions');
    expect(cards).toContain('Invoices');
    expect(cards).toContain('Week');
    expect(cards).toContain('Month');
    expect(cards).toContain('$8 000');
    expect(cards).toContain('Name');
    expect(cards).toContain('Transaction ID');
    expect(cards).toContain('Card');
    expect(cards).toContain('Date');
    expect(cards).toContain('Amount');
    expect(cards).toContain('openNewCardDialog()');
    expect(cards).toContain('slice(0, 5)');
    expect(cards).toContain('slice(0, 6)');
    expect(cards).toContain('placeholderTransactions');
    expect(cards).toContain('placeholderInvoices');
    expect(cards).not.toContain('Gerencie seus cartões e faturas');
    expect(cards).not.toContain('Split view: fatura + lançamentos');
    expect(cards).not.toContain('grid-cols-[510px_309px]');
    expect(cards).not.toContain('Active cards and monthly utilization');
    expect(cards).not.toContain('Current month movement');
  });

  it('keeps cards data sourced from app services with local view models only', () => {
    const cards = read('./src/app/features/cards/cards.component.ts');

    expect(cards).toContain('private cardService = inject(CardService)');
    expect(cards).toContain('private transactionService = inject(TransactionService)');
    expect(cards).toContain('getCards()');
    expect(cards).toContain('getByMonthYear');
    expect(cards).toContain('interface VisualCard');
    expect(cards).toContain('interface TransactionRow');
    expect(cards).toContain('interface InvoiceItem');
    expect(cards).toContain('interface WeeklyExpensePoint');
  });
});
