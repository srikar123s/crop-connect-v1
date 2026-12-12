// Checkout.js
import React, { useState, useEffect, useContext } from 'react';
import './Check.css';
import { useNavigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Link } from 'react-router-dom';
import { CartContext } from '../../context/CartContext';
import images from '../../Images';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShoppingCart, faTrash } from '@fortawesome/free-solid-svg-icons';
import ConfirmationModal from './ConfirmationModal';
import axios from 'axios';

function Check() {
    const navigate = useNavigate();
    const { cartItems, changeQuantity, removeItem } = useContext(CartContext);
    const [modalVisible, setModalVisible] = useState(false);
    const [showCheckoutLayout, setShowCheckoutLayout] = useState(true);
    const [showPaymentMethods, setShowPaymentMethods] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
    const [showReviewSection, setShowReviewSection] = useState(false);
    const [orderNumber, setOrderNumber] = useState('');
    const [deliveryDate, setDeliveryDate] = useState(new Date()); // Initialize as Date object
    const [checkoutError, setCheckoutError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        mobile: '',
        pincode: '',
        address: '',
        area: '',
        landmark: '',
        town: '',
        state: ''

    });
    const API = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";
    const getItemPrice = (item) => {
        if (typeof item?.price === 'number') return item.price;
        const match = typeof item?.price === 'string' ? item.price.match(/₹([\d,]+(?:\.\d+)?)/) : null;
        return match ? Number(match[1].replace(/,/g, '')) : 0;
    };


    const [suggestions, setSuggestions] = useState([]);
    const apiKey = "whPX3G7QEWtqSJqH4DQWTmM3_PgZk7aRR39hIH1GyIc";

    // Handle input change for form fields
    const handleInputChange = (e) => {
        const { id, value } = e.target;
        setFormData((prevData) => ({
            ...prevData,
            [id]: value,
        }));

        // Trigger autocomplete for address
        if (id === "address" && value.length >= 3) {
            fetchSuggestions(value);
        }
    };

    // Fetch suggestions from HERE Autocomplete API
    const fetchSuggestions = async (query) => {
        const url = `https://autocomplete.search.hereapi.com/v1/autocomplete?q=${encodeURIComponent(query)}&apiKey=${apiKey}`;
        try {
            const response = await fetch(url);
            const data = await response.json();
            setSuggestions(data.items);
        } catch (error) {
            console.error("Error fetching address suggestions:", error);
        }
    };

    // Handle selection of address suggestion
    const handleSuggestionClick = (address) => {
        setFormData({
            ...formData,
            address: address.street || "",
            area: address.street  || "",
            town: address.city || "",
            state: address.state || "",
            pincode: address.postalCode || "",
        });
        setSuggestions([]); // Clear suggestions after selection
    };

  



    const toggleModal = () => {
        setModalVisible(prev => !prev);
    };

    useEffect(() => {
        // Set delivery date to 3 days from now when component mounts
        const date = new Date();
        date.setDate(date.getDate() + 3);
        setDeliveryDate(date);
    }, []);

    const totalAmount = cartItems.reduce((total, item) => {
        return total + getItemPrice(item) * item.quantity;

    }, 0);
    const deliveryCharge = totalAmount >= 1000 || cartItems.length < 1 ? 0 : 50;
    useEffect(() => {
        if (cartItems.length <= 0) {
            navigate('/');
        }
        if (!localStorage.getItem('token')) {
            navigate('/login', { replace: true, state: { from: '/check' } });
        }
    }, [cartItems, navigate]);

    function validateForm() {
        let isValid = true;
        let firstInvalid = null;

        const name = document.getElementById('name');
        if (name.value.trim() === '') {
            showError(name, 'Name is required');
            isValid = false;
            firstInvalid ||= name;
        } else {
            clearError(name);
        }

        const mobile = document.getElementById('mobile');
        if (!/^[0-9]{10}$/.test(mobile.value)) {
            showError(mobile, 'Please enter a valid 10-digit mobile number');
            isValid = false;
            firstInvalid ||= mobile;
        } else {
            clearError(mobile);
        }

        const pincode = document.getElementById('pincode');
        if (!/^[0-9]{6}$/.test(pincode.value)) {
            showError(pincode, 'Please enter a valid 6-digit pincode');
            isValid = false;
            firstInvalid ||= pincode;
        } else {
            clearError(pincode);
        }

        const address = document.getElementById('address');
        if (address.value.trim() === '') {
            showError(address, 'Address is required');
            isValid = false;
            firstInvalid ||= address;
        } else {
            clearError(address);
        }

        const area = document.getElementById('area');
        if (area.value.trim() === '') {
            showError(area, 'Area is required');
            isValid = false;
            firstInvalid ||= area;
        } else {
            clearError(area);
        }

        const town = document.getElementById('town');
        if (town.value.trim() === '') {
            showError(town, 'Town is required');
            isValid = false;
            firstInvalid ||= town;
        } else {
            clearError(town);
        }

        const state = document.getElementById('state');
        if (state.value.trim() === '') {
            showError(state, 'State is required');
            isValid = false;
            firstInvalid ||= state;
        } else {
            clearError(state);
        }

        if (!isValid && firstInvalid) {
            setCheckoutError('Please complete the highlighted shipping fields.');
            firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            firstInvalid.focus();
        } else {
            setCheckoutError('');
        }
        return isValid;
    }

    function showError(input, message) {
        const formControl = input.parentElement;
        const errorElement = formControl.querySelector('.error-message') || document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.innerText = message;
        if (!formControl.querySelector('.error-message')) {
            formControl.appendChild(errorElement);
        }
        input.className = 'form-control is-invalid';
    }

    // Function to clear error messages
    function clearError(input) {
        const formControl = input.parentElement;
        const errorElement = formControl.querySelector('.error-message');
        if (errorElement) {
            formControl.removeChild(errorElement);
        }
        input.className = 'form-control';
    }

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    };


    const handlePaymentSelection = (event) => {
        setSelectedPaymentMethod(event.target.value);
    };


    function proceedToPayment() {
        if (validateForm()) {
            setShowCheckoutLayout(false);
            setShowPaymentMethods(true);
            setShowReviewSection(false);
            scrollToTop();
        }
    }

    function makePayment() {
        if (!selectedPaymentMethod) {
            setCheckoutError('Please select a payment method.');
            return;
        }
        setCheckoutError('');
        setShowPaymentMethods(false);
        setShowReviewSection(true);
        scrollToTop();
    }

    // Send the order details to the backend to save order and send WhatsApp message
    const handleOrder = async () => {
        if (isSubmitting) return;
        setCheckoutError('');
        setIsSubmitting(true);

        // Set delivery date 3 days from now
        const deliveryDate = new Date();
        deliveryDate.setDate(deliveryDate.getDate() + 3);

        // Generate a random order number
        const newOrderNumber = Math.floor(10000000 + Math.random() * 90000000).toString();
        setOrderNumber(newOrderNumber);

        // Get the user's phone number from the form input (Assuming there's an input field for phone number)
        const userPhoneNumber = formData.mobile; // Make sure there's a phoneNumber input field

        // Prepare the list of items (cartItems is assumed to be an array of objects with name, price, and quantity)
        const orderItems = cartItems.map(item => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price
        }));

        const order = {
            "email": localStorage.getItem('user'),
            "orderId": newOrderNumber,
            "orderDate": new Date(),
            "deliveryDate": deliveryDate.toDateString(),
            "orderItems": cartItems,
            "orderStatus": "confirmed"
        }
        const headers = {
            Authorization: `Bearer ${localStorage.getItem('token')}`
        };

        try {
            await axios.post(`${API}/api/orders/`, order, { headers });
            await axios.post(`${API}/api/twilio/send-whatsapp`, {
                phoneNumber: userPhoneNumber,
                orderId: newOrderNumber,
                orderDate: new Date().toDateString(),
                deliveryDate: deliveryDate.toDateString(),
                orderItems: orderItems
            }, { headers });
            setModalVisible(true);
        } catch (error) {
            console.error('Error placing order:', error);
            setCheckoutError(error.response?.data?.message || 'Could not place the order. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };


    return (
        <div>
            {/* Header Section */}
            <header className="py-3 bg-light text-black">
                <div className="container">
                    <div className="d-flex justify-content-between align-items-center">
                        <Link to="/" className="navbar-brand">
                            <img src={images['logo']} alt="Crop Connect Logo" width="50" /> <b>Crop Connect</b>
                        </Link>
                        <nav>
                            <ul className="nav">
                                <button className="btn nav-item" onClick={() => navigate('/')}>Home</button>
                                <button className="btn nav-item" onClick={() => { navigate('/seeds') }}>Seeds</button>
                                <button className="btn nav-item" onClick={() => navigate('/fer')}>Fertilizers</button>
                                <button className="btn nav-item" onClick={() => navigate('/tools')}>Tools</button>
                            </ul>
                        </nav>

                        <div className="icon d-flex align-items-center">
                            <button type="button" className="btn position-relative me-3" aria-label="Shopping cart">
                                <FontAwesomeIcon icon={faShoppingCart} id='cart-btn' style={{ cursor: 'pointer' }} />
                                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                                    {cartItems.reduce((acc, item) => acc + item.quantity, 0)}
                                </span>
                            </button>

                        </div>
                    </div>
                </div>
            </header>

            <main>
                <div class="pcontainer">
                    <div className="checkout-progress">
                        <div className={`step ${showCheckoutLayout ? 'active' : ''}`}>1. Shipping Info</div>
                        <div className={`step ${showPaymentMethods ? 'active' : ''}`}>2. Payment</div>
                        <div className={`step ${showReviewSection ? 'active' : ''}`}>3. Review</div>
                    </div>

                    {showCheckoutLayout && <div className="checkout-layout">
                        <div className="checkout-form">
                            <h2>Shipping Information</h2>
                            <form id="checkout-form" onSubmit={(e) => e.preventDefault()}>
                                <label htmlFor="country">Country/Region</label>
                                <select id="country" name="country" required autoComplete="country">
                                    <option value="India">India</option>
                                </select>

                                <label htmlFor="name">Full Name (First and Last Name)</label>
                                <input
                                    type="text"
                                    id="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    name="name"
                                    autoComplete="name"
                                    required
                                />

                                <label htmlFor="mobile">Mobile Number</label>
                                <input
                                    type="tel"
                                    id="mobile"
                                    value={formData.mobile}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="10-digit number"
                                    pattern="[0-9]{10}"
                                    name="tel"
                                    autoComplete="tel"
                                />

                                <label htmlFor="pincode">Pincode</label>
                                <input
                                    type="text"
                                    id="pincode"
                                    value={formData.pincode}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="6-digit PIN code"
                                    name="postal-code"
                                    autoComplete="postal-code"
                                />

                                <label htmlFor="address">Flat, House no., Building, Company, Apartment</label>
                                <input
                                    type="text"
                                    id="address"
                                    value={formData.address}
                                    onChange={handleInputChange}
                                    autoComplete="street-address"
                                    required
                                />
                                {/* Display Suggestions */}
                                {suggestions.length > 0 && (
                                    <ul>
                                        {suggestions.map((item, index) => (
                                            <li key={index} onClick={() => handleSuggestionClick(item.address)}>
                                                {item.address.label}
                                            </li>
                                        ))}
                                    </ul>
                                )}

                                <label htmlFor="area">Area, Street, Sector, Village</label>
                                <input
                                    type="text"
                                    id="area"
                                    value={formData.area}
                                    onChange={handleInputChange}
                                    autoComplete="address-level3"
                                    required
                                />

                                <label htmlFor="landmark">Landmark</label>
                                <input
                                    type="text"
                                    id="landmark"
                                    value={formData.landmark}
                                    onChange={handleInputChange}
                                    autoComplete="off"
                                    placeholder="E.g. near Apollo Hospital"
                                />

                                <label htmlFor="town">Town/City</label>
                                <input
                                    type="text"
                                    id="town"
                                    value={formData.town}
                                    onChange={handleInputChange}
                                    autoComplete="address-level2"
                                    required
                                />

                                <label htmlFor="state">State</label>
                                <select id="state" name="state" value={formData.state} onChange={handleInputChange} autoComplete="address-level1" required>
                                    <option value="" disabled>Choose a state</option>
                                    <option value="Andhra Pradesh">Andhra Pradesh</option>
                                    <option value="Maharashtra">Maharashtra</option>
                                    <option value="Karnataka">Karnataka</option>
                                    <option value="Tamil Nadu">Tamil Nadu</option>
                                </select>

                                {checkoutError && <div className="checkout-error" role="alert">{checkoutError}</div>}
                                <button type="button" id="proceed-button" onClick={proceedToPayment}>
                                    Proceed to Payment
                                </button>
                            </form>
                        </div>

                        <div class="order-summary">
                            <h2>Order Summary</h2>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                        <th>Total</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody id="cart-items"></tbody>
                                {
                                    cartItems.map((item) => (
                                        <tr key={item._id}>
                                            <td className="align-middle">
                                                <div className="d-flex align-items-center">
                                                    <img
                                                        src={images[item.image]}
                                                        alt={item.name}
                                                        style={{ width: '50px', height: '50px', objectFit: 'cover', marginRight: '10px' }}
                                                    />
                                                    <span>{item.name}</span>
                                                </div>

                                            </td>
                                            <td className="align-middle">
                                                <div className="d-flex align-items-center">
                                                    <button className="btn btn-sm btn-secondary me-2" onClick={() => changeQuantity(item._id, -1)}>-</button>
                                                    <span>{item.quantity}</span>
                                                    <button className="btn btn-sm btn-secondary ms-2" onClick={() => changeQuantity(item._id, 1)}>+</button>
                                                </div>
                                            </td>
                                            <td className="align-middle">₹{getItemPrice(item)}</td>
                                            <td className="align-middle">₹{getItemPrice(item) * item.quantity}</td>
                                            <td className="align-middle">
                                                <button className="btn btn-sm btn-danger" onClick={() => removeItem(item._id)}>
                                                    <FontAwesomeIcon icon={faTrash} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                }
                                <tr>
                                    <td>
                                        <br />
                                    </td>
                                </tr>
                                <tr>
                                    <td>Subtotal :</td>
                                    <td id="cart-total">₹{totalAmount}</td>
                                </tr>
                                <tr>
                                    <td>Delivery Charge :</td>
                                    <td id="delivery-charge">₹{deliveryCharge}</td>
                                </tr>
                                <tr>
                                    <td><strong>Total Amount :</strong></td>
                                    <td id="final-amount"><strong>₹{totalAmount + deliveryCharge}</strong></td>
                                </tr>
                            </table>
                        </div>
                    </div>}

                    {showPaymentMethods && <div className="payment-methods" id="payment-methods" style={{ display: 'block' }}>
                        <h2> Payment Method</h2>

                        <div class="payment-method">
                            <input type="radio" id="credit-debit" name="payment" value="credit-debit" onChange={handlePaymentSelection} />
                            <label for="credit-debit">Credit or debit card <br />
                                <img src={images['visa']} alt="Visa" width="30" />
                                <img src={images['master']} alt="MasterCard" width="30" />
                                <img src={images['rupay']} alt="RuPay" width="30" />
                            </label>
                        </div>
                        <br />
                        <div class="payment-method">
                            <input type="radio" id="net-banking" name="payment" value="net-banking" onChange={handlePaymentSelection} />
                            <label for="net-banking">Net Banking <br />
                                <img src={images['ic']} alt="ICICI Bank" width="30" />
                                <img src={images['hd']} alt="HDFC Bank" width="30" />
                                <img src={images['ax']} alt="Axis Bank" width="30" />
                                <img src={images['sbi']} alt="SBI" width="30" />
                            </label>
                        </div>
                        <br />
                        <div class="payment-method">
                            <input type="radio" id="wallet" name="payment" value="wallet" onChange={handlePaymentSelection} />
                            <label for="wallet">Wallet <br />
                                <img src={images['pap']} alt="Paytm" width="30" />
                                <img src={images['pp']} alt="PhonePe" width="30" />
                                <img src={images['gp']} alt="Google Pay" width="30" />
                            </label>
                        </div>
                        <br />
                        <div class="payment-method">
                            <input type="radio" id="cod" name="payment" value="cod" onChange={handlePaymentSelection} />
                            <label for="net-banking">Cash On Delivery <br />
                                <img src={images['cod']} alt="cod" width="30" />

                            </label>
                        </div>

                        {checkoutError && <div className="checkout-error" role="alert">{checkoutError}</div>}
                        <button className="use-payment" id="proceed-payment" onClick={makePayment}>Use this Payment Method</button>
                    </div>}

                    {showReviewSection && <div className="review-section" id="review-section" style={{ display: 'block' }}>
                        <h2>Review Your Order</h2>
                        <div class="order-summary">
                            <h3>Order Summary</h3>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Quantity</th>
                                        <th>Price</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody id="order-summary-items"></tbody>
                                {
                                    cartItems.map((item) => (
                                        <tr key={item._id}>
                                            <td className="align-middle">
                                                <div className="d-flex align-items-center">
                                                    <img
                                                        src={images[item.image]}
                                                        alt={item.name}
                                                        style={{ width: '50px', height: '50px', objectFit: 'cover', marginRight: '10px' }}
                                                    />
                                                    <span>{item.name}</span>
                                                </div>

                                            </td>
                                            <td className="align-middle">
                                                <div className="d-flex align-items-center">

                                                    <span>{item.quantity}</span>

                                                </div>
                                            </td>
                                            <td className="align-middle">₹{getItemPrice(item)}</td>
                                            <td className="align-middle">₹{getItemPrice(item) * item.quantity}</td>

                                        </tr>
                                    ))
                                }
                            </table>
                            <h5>Payment Method:<strong> {selectedPaymentMethod}</strong></h5>
                            <h5>Delivery Date: <strong id="delivery-date">{deliveryDate.toDateString()}</strong></h5>
                            <h5>Total Amount: <b id="final-amount-review">₹{totalAmount + deliveryCharge}</b></h5>
                        </div>
                        <br />
                        {checkoutError && <div className="checkout-error" role="alert">{checkoutError}</div>}
                        <button id="confirm-order" onClick={handleOrder} disabled={isSubmitting}>
                            {isSubmitting ? 'Placing Order...' : 'Confirm Order and Pay'}
                        </button>
                        <ConfirmationModal visible={modalVisible}
                            onClose={toggleModal} orderNumber={orderNumber} />

                    </div>}

                    <div class="customer-support">
                        <div id="support-text">Need help? Contact our customer support team.</div>
                        <button id="support-btn" onClick={() => {
                                    navigate('/#contact');
                                    setTimeout(() => {
                                        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                                    }, 200);
                                }}>Support</button>
                        
                    </div>


                </div>
            </main>
        </div>
    )
};

export default Check;
