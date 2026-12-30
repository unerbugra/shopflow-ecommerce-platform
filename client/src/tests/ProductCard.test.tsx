import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';

import ProductCard from '../components/ProductCard';

const { mockAddToCart } = vi.hoisted(() => ({
  mockAddToCart: vi.fn(),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: mockAddToCart,
  }),
}));

const product = {
  id: 1,
  name: 'Test Product',
  description: 'Test description',
  price: '100.00',
  stock_quantity: 3,
};

beforeEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('ProductCard', () => {
  it('should display product information correctly', () => {
    render(<ProductCard item={product} />);

    expect(
      screen.getByText(product.name)
    ).toBeInTheDocument();

    expect(
      screen.getByText(product.description)
    ).toBeInTheDocument();

    expect(
      screen.getByText('Stok: 3 adet')
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        Number(product.price).toLocaleString('tr-TR', {
          style: 'currency',
          currency: 'TRY',
        })
      )
    ).toBeInTheDocument();
  });

  it('should prevent adding out-of-stock products to the cart', async () => {
    const user = userEvent.setup();

    render(
      <ProductCard
        item={{ ...product, stock_quantity: 0 }}
      />
    );

    const button = screen.getByRole('button', {
      name: 'Stokta Yok',
    });

    expect(button).toBeDisabled();

    await user.click(button);

    expect(mockAddToCart).not.toHaveBeenCalled();
  });

  it('should prevent quantity from going below one', async () => {
    const user = userEvent.setup();

    render(<ProductCard item={product} />);

    const decreaseButton = screen.getByRole('button', {
      name: 'Adedi azalt',
    });

    expect(decreaseButton).toBeDisabled();

    await user.click(decreaseButton);

    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('should prevent quantity from exceeding available stock', async () => {
    const user = userEvent.setup();

    render(<ProductCard item={product} />);

    const increaseButton = screen.getByRole('button', {
      name: 'Adedi artır',
    });

    await user.click(increaseButton);
    await user.click(increaseButton);

    expect(screen.getByText('3')).toBeInTheDocument();
    expect(increaseButton).toBeDisabled();

    await user.click(increaseButton);

    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('should add the product with the selected quantity to the cart', async () => {
    const user = userEvent.setup();

    render(<ProductCard item={product} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Adedi artır',
      })
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Sepete Ekle',
      })
    );

    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(mockAddToCart).toHaveBeenCalledWith(product, 2);
  });
});