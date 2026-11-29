import type { Locator, Page } from '@playwright/test';
import { parsePriceToCents } from '../utils/price';

export class CheckoutOverviewPage {
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  async getItemPricesInCents(): Promise<number[]> {
    const prices = await this.itemPrices.allTextContents();
    return prices.map(parsePriceToCents);
  }

  async getSubtotalInCents(): Promise<number> {
    return parsePriceToCents(await this.subtotalLabel.innerText());
  }

  async getTaxInCents(): Promise<number> {
    return parsePriceToCents(await this.taxLabel.innerText());
  }

  async getTotalInCents(): Promise<number> {
    return parsePriceToCents(await this.totalLabel.innerText());
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
