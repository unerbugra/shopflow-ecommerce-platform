import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';

import Cart from '../pages/Cart';

const { mockUseCart, mockRefreshCart, mockFetch } = vi.hoisted(() => ({
  mockUseCart: vi.fn(),
  mockRefreshCart: vi.fn(),
  mockFetch: vi.fn(),
}));

vi.mock('../context/CartContext', () => ({
  useCart: mockUseCart,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: 'test-token',
  }),
}));

const product = {
  id: 1,
  name: 'Test Product',
  description: 'Test description',
  price: '100.00',
  stock_quantity: 10,
};

const cartItems = [
  {
    item: product,
    quantity: 2,
  },
];

function renderCart(items = cartItems) {
  mockUseCart.mockReturnValue({
    cart: items,
    removeFromCart: vi.fn(),
    increaseQuantity: vi.fn(),
    decreaseQuantity: vi.fn(),
    refreshCart: mockRefreshCart,
  });

  return render(
    <MemoryRouter>
      <Cart />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal('fetch', mockFetch);
  mockRefreshCart.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Cart', () => {
  it('should display the empty cart state', () => {
    renderCart([]);

    expect(
      screen.getByText('Sepetiniz şu anda boş')
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: 'Alışverişe Devam Et',
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('button', {
        name: 'Siparişi Tamamla',
      })
    ).not.toBeInTheDocument();

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('should display cart items and calculate the correct total', () => {
    renderCart();

    expect(
      screen.getByText(product.name)
    ).toBeInTheDocument();

    expect(
      screen.getByText('Sepetinizde 2 adet ürün bulunuyor.')
    ).toBeInTheDocument();

    const expectedTotal = (200).toLocaleString('tr-TR', {
      style: 'currency',
      currency: 'TRY',
    });

    const summary = screen.getByRole('complementary');

    expect(
      within(summary).getAllByText(expectedTotal)
    ).toHaveLength(2);
  });

  it('should complete checkout and refresh the cart', async () => {
    const user = userEvent.setup();

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        order_id: 10,
      }),
    });

    renderCart();

    await user.click(
      screen.getByRole('button', {
        name: 'Siparişi Tamamla',
      })
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/orders'),
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer test-token',
          'Content-Type': 'application/json',
        },
      }
    );

    expect(
      await screen.findByRole('status')
    ).toHaveTextContent(
      'Siparişiniz başarıyla oluşturuldu! Sipariş numarası: #10'
    );

    expect(mockRefreshCart).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole('button', {
        name: 'Siparişi Tamamla',
      })
    ).toBeDisabled();
  });

  it('should display an error when checkout fails', async () => {
    const user = userEvent.setup();

    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        message: 'Yeterli stok yok.',
      }),
    });

    renderCart();

    await user.click(
      screen.getByRole('button', {
        name: 'Siparişi Tamamla',
      })
    );

    expect(
      await screen.findByRole('alert')
    ).toHaveTextContent('Yeterli stok yok.');

    expect(mockRefreshCart).not.toHaveBeenCalled();

    expect(
      screen.getByRole('button', {
        name: 'Siparişi Tamamla',
      })
    ).toBeEnabled();
  });

  it('should prevent duplicate checkout requests while processing', async () => {
    const user = userEvent.setup();

    let resolveCheckout!: (response: unknown) => void;

    mockFetch.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCheckout = resolve;
        })
    );

    renderCart();

    await user.click(
      screen.getByRole('button', {
        name: 'Siparişi Tamamla',
      })
    );

    const pendingButton = screen.getByRole('button', {
      name: 'Sipariş Oluşturuluyor...',
    });

    expect(pendingButton).toBeDisabled();

    expect(
      screen.getByRole('button', {
        name: 'Test Product adedini artır',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('button', {
        name: 'Test Product adedini azalt',
      })
    ).toBeDisabled();

    expect(
      screen.getByRole('button', {
        name: 'Test Product ürününü kaldır',
      })
    ).toBeDisabled();

    await user.click(pendingButton);

    expect(mockFetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveCheckout({
        ok: true,
        json: async () => ({
          success: true,
          order_id: 10,
        }),
      });
    });

    expect(
      await screen.findByRole('status')
    ).toBeInTheDocument();

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});