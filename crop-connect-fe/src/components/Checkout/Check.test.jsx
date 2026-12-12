import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import Check from './Check';

jest.mock('axios', () => ({ post: jest.fn() }));
jest.mock('../../Images', () => ({}));

const cart = [{ _id: 'seed-1', name: 'Tomato seeds', price: 150, quantity: 1 }];

function LoginDestination() {
    const { state } = useLocation();
    return <div>{state.message} Return to {state.from}</div>;
}

beforeEach(() => {
    localStorage.setItem('token', 'checkout-session');
    localStorage.setItem('user', 'buyer@example.com');
    localStorage.setItem('cart', JSON.stringify(cart));
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
    axios.post.mockReset();
});

function submitOrder() {
    render(
        <AuthProvider>
            <CartProvider>
                <MemoryRouter initialEntries={['/check']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                    <Routes>
                        <Route path="/check" element={<Check />} />
                        <Route path="/login" element={<LoginDestination />} />
                    </Routes>
                </MemoryRouter>
            </CartProvider>
        </AuthProvider>
    );

    const shippingFields = [
        [/full name/i, 'Test Buyer'],
        [/mobile number/i, '9876543210'],
        [/pincode/i, '531036'],
        [/flat, house/i, '10 Market Road'],
        [/area, street/i, 'Market Area'],
        [/town\/city/i, 'Chodavaram'],
        [/^state$/i, 'Andhra Pradesh'],
    ];
    for (const [label, value] of shippingFields) {
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Proceed to Payment' }));
    fireEvent.click(screen.getByRole('radio', { name: /cash on delivery/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Use this Payment Method' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Order and Pay' }));
}

test('submits the order with the signed-in session', async () => {
    axios.post.mockResolvedValue({ status: 201 });
    submitOrder();

    expect(await screen.findByText('Order Confirmed!')).toBeTruthy();
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/orders\/$/),
        expect.objectContaining({ phoneNumber: '9876543210', orderItems: cart }),
        { headers: { Authorization: 'Bearer checkout-session' } }
    );
});

test('returns to sign-in and preserves the cart when the order API rejects the session', async () => {
    axios.post.mockRejectedValue({ response: { status: 401 } });
    submitOrder();

    expect(await screen.findByText('Please sign in again to place your order. Return to /check')).toBeTruthy();
    expect(localStorage.getItem('token')).toBeNull();
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual(cart);
    expect(axios.post).toHaveBeenCalledTimes(1);
});

test('keeps checkout open when the order server is unreachable', async () => {
    axios.post.mockRejectedValue({ code: 'ERR_NETWORK' });
    submitOrder();

    expect((await screen.findByRole('alert')).textContent).toContain('Could not reach the Crop Connect server.');
    expect(screen.getByRole('button', { name: 'Confirm Order and Pay' }).disabled).toBe(false);
});
