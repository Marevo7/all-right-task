import type { Locator, Page } from '@playwright/test';
import { parsePriceToCents } from '../utils/price';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly title: Locator;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;
  readonly activeSortOption: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('title');
    this.items = page.getByTestId('inventory-item');
    this.itemNames = page.getByTestId('inventory-item-name');
    this.itemPrices = page.getByTestId('inventory-item-price');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.activeSortOption = page.getByTestId('active-option');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  getItem(index: number): { name: Locator; price: Locator; addToCartButton: Locator } {
    const item = this.items.nth(index);
    return {
      name: item.getByTestId('inventory-item-name'),
      price: item.getByTestId('inventory-item-price'),
      addToCartButton: item.getByRole('button', { name: 'Add to cart' }),
    };
  }

  async addToCart(productName: string): Promise<void> {
    await this.items
      .filter({ has: this.page.getByText(productName, { exact: true }) })
      .getByRole('button', { name: 'Add to cart' })
      .click();
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async getItemNames(): Promise<string[]> {
    return this.itemNames.allTextContents();
  }

  async getItemPricesInCents(): Promise<number[]> {
    const prices = await this.itemPrices.allTextContents();
    return prices.map(parsePriceToCents);
  }
}
