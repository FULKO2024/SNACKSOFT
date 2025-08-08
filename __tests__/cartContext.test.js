import { render, screen, act } from '@testing-library/react';
import { CartProvider, useCart } from '../lib/cartContext';
import '@testing-library/jest-dom';

// A test component that consumes the cart context
const TestComponent = () => {
  const { cart, addToCart, removeFromCart, getCartTotal } = useCart();
  const sampleProduct = { id: 1, name: 'Test Coffee', price: '5.00' };

  return (
    <div>
      <div data-testid="cart-total">${getCartTotal()}</div>
      <button onClick={() => addToCart(sampleProduct)}>Add Coffee</button>
      <button onClick={() => removeFromCart(sampleProduct.id)}>Remove Coffee</button>
      <ul>
        {cart.map(item => (
          <li key={item.id}>{item.name} - {item.quantity}</li>
        ))}
      </ul>
    </div>
  );
};

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
    removeItem: (key) => {
      delete store[key];
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});


describe('CartContext', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  it('should add an item to the cart', () => {
    render(
      <CartProvider>
        <TestComponent />
      </CartProvider>
    );

    const addButton = screen.getByText('Add Coffee');
    act(() => {
      addButton.click();
    });

    expect(screen.getByText('Test Coffee - 1')).toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$5.00');
  });

  it('should increase quantity if item is already in cart', () => {
    render(
      <CartProvider>
        <TestComponent />
      </CartProvider>
    );

    const addButton = screen.getByText('Add Coffee');
    act(() => {
      addButton.click();
      addButton.click();
    });

    expect(screen.getByText('Test Coffee - 2')).toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$10.00');
  });

  it('should remove an item from the cart', () => {
    render(
      <CartProvider>
        <TestComponent />
      </CartProvider>
    );

    const addButton = screen.getByText('Add Coffee');
    act(() => {
      addButton.click();
    });

    expect(screen.getByText('Test Coffee - 1')).toBeInTheDocument();

    const removeButton = screen.getByText('Remove Coffee');
    act(() => {
      removeButton.click();
    });

    expect(screen.queryByText('Test Coffee - 1')).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent('$0.00');
  });
});
