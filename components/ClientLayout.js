import { CartProvider } from '../lib/cartContext';

const ClientLayout = ({ children }) => {
  return (
    <CartProvider>
      {/* This is where shared UI for the client PWA would go, e.g., a header or nav bar */}
      <div className="client-pwa-container">
        {children}
      </div>
    </CartProvider>
  );
};

export default ClientLayout;
