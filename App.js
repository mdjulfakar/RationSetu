import React, {useEffect, useMemo, useState} from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Image,
  Linking,
  AppState,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Application from 'expo-application';

const API_BASE_URL = 'https://rationsetu-service.onrender.com';
const KEY = 'rationsetu_v1';
const LANGUAGE_KEY = 'rationsetu_language';
const PROFILE_KEY = 'rationsetu_customer_profile_v1';
const CART_KEY = 'rationsetu_cart_v1';
const PRESENCE_CLIENT_KEY = 'rationsetu_presence_client_id';
const HEARTBEAT_INTERVAL = 15000;

const SUPPORT_PHONE = '+917006571501';
const SUPPORT_EMAIL = 'rationsetuofficial@gmail.com';

const initialProducts = [
  {id: 'p1', name: 'चावल', unit: 'किलो', price: 38, stock: 500},
  {id: 'p2', name: 'गेहूँ', unit: 'किलो', price: 30, stock: 500},
  {id: 'p3', name: 'आटा', unit: 'किलो', price: 36, stock: 200},
  {id: 'p4', name: 'चीनी', unit: 'किलो', price: 45, stock: 100},
  {id: 'p5', name: 'सरसों तेल', unit: 'लीटर', price: 145, stock: 80},
  {id: 'p6', name: 'दाल', unit: 'किलो', price: 110, stock: 100},
];

const translations = {
  hi: {
    tagline: 'आपका राशन, आपके घर तक!',
    online: '🟢 ऑनलाइन सेवा',
    offline: '🔴 ऑफलाइन सेवा',
    home: 'होम',
    myOrders: 'मेरे ऑर्डर',
    shopAdmin: 'दुकान एडमिन',
    settings: 'सेटिंग्स',
    profile: 'ग्राहक प्रोफाइल',
    cart: 'मेरा कार्ट',
    language: 'भाषा',
    chooseLanguage: 'अपनी पसंद की भाषा चुनें',
    savedLanguage: 'भाषा सेव हो गई।',
    wait: 'कृपया इंतजार करें...',
    orderTitle: 'राशन और किराना ऑर्डर करें',
    serviceArea: 'सेवा क्षेत्र: जटवारा और आसपास, शुरुआती 15 km',
    search: 'सामान खोजें',
    available: 'उपलब्ध',
    noProduct: 'कोई सामान नहीं मिला।',
    deliveryInfo: 'डिलीवरी की जानकारी',
    customerName: 'ग्राहक का नाम',
    mobile: '10 अंकों का मोबाइल नंबर',
    fullAddress: 'पूरा घर का पता',
    pinCode: '6 अंकों का PIN Code',
    offers: 'आज के ऑफर',
    offerTitle: 'ऑफर का शीर्षक',
    offerDescription: 'ऑफर का विवरण',
    addOffer: 'ऑफर जोड़ें',
    saveOffer: 'ऑफर सेव करें',
    editOffer: 'ऑफर एडिट करें',
    activateOffer: 'ऑफर चालू करें',
    deactivateOffer: 'ऑफर बंद करें',
    chooseOfferImage: 'ऑफर की फोटो चुनें',
    reasonView: 'Reason देखें',
    pinRequired: 'सही 6 अंकों का PIN Code भरें।',
    total: 'कुल',
    paymentCod: 'भुगतान: सामान मिलने पर नकद (COD)',
    sendOrder: 'COD ऑर्डर भेजें',
    orderSuccess: 'ऑर्डर सफलतापूर्वक भेज दिया गया!',
    orderSaved: 'आपका ऑर्डर ऑनलाइन दुकान के सर्वर पर सेव हो गया है।',
    goHome: 'होम पर जाएँ',
    seeOrders: 'मेरे ऑर्डर देखें',
    noOrderForPhone: 'अभी इस फोन में कोई ऑर्डर रिकॉर्ड नहीं है।',
    adminLogin: 'दुकान एडमिन लॉगिन',
    adminId: 'Admin ID',
    adminPassword: 'Admin Password',
    adminPanel: 'दुकान एडमिन पैनल',
    orderCount: 'कुल ऑर्डर',
    refreshOrders: 'ऑर्डर रिफ्रेश करें',
    addProductTitle: 'नया सामान जोड़ें',
    productName: 'सामान का नाम',
    price: 'कीमत ₹',
    stock: 'स्टॉक',
    addProduct: 'सामान जोड़ें',
    allOrders: 'सभी ऑनलाइन ऑर्डर',
    noOrders: 'अभी कोई ऑर्डर नहीं आया है।',
    status: 'स्थिति',
    accept: 'स्वीकार करें',
    preparing: 'तैयारी में',
    outForDelivery: 'डिलीवरी के लिए निकला',
    delivered: 'डिलीवरी पूरी',
    cancel: 'ऑर्डर रद्द करें',
    shopInfo: 'दुकान की जानकारी',
    logout: 'Admin Logout',
    infoIncomplete: 'जानकारी अधूरी',
    fillName: 'कृपया ग्राहक का नाम भरें।',
    wrongMobile: 'मोबाइल नंबर गलत',
    fillMobile: '10 अंकों का मोबाइल नंबर भरें।',
    addressIncomplete: 'पता अधूरा',
    fillAddress: 'पूरा घर का पता भरें।',
    noItem: 'सामान नहीं चुना',
    chooseItem: 'कम से कम एक सामान चुनें।',
    orderNotSaved: 'ऑर्डर सेव नहीं हुआ।',
    orderSuccessTitle: '✅ ऑर्डर सफल!',
    orderServerSuccess: 'आपका ऑर्डर दुकान के सर्वर पर सफलतापूर्वक पहुँच गया है।',
    orderFailed: 'ऑर्डर नहीं हुआ',
    adminInfo: 'Admin ID और Password भरें।',
    adminFailed: 'Admin login असफल हुआ।',
    adminError: 'Admin Login Error',
    success: '✅ सफल',
    adminLoginSuccess: 'Admin Login सफल हो गया।',
    ordersNotLoaded: 'ऑर्डर लोड नहीं हुए',
    orderUpdated: 'ऑर्डर की स्थिति अपडेट हो गई।',
    updateFailed: 'अपडेट असफल',
    productInfo: 'सामान, कीमत और स्टॉक भरें।',
    productImage: 'सामान की फोटो',
    choosePhoto: 'फोन से फोटो चुनें',
    replacePhoto: 'फोटो बदलें',
    uploadFailed: 'फोटो अपलोड नहीं हो पाई।',
    photoUploaded: 'फोटो सेव हो गई।',
    wrongInfo: 'गलत जानकारी',
    priceStockError: 'कीमत और स्टॉक सही भरें।',
    productNotAdded: 'सामान नहीं जुड़ पाया।',
    productAdded: 'नया सामान सर्वर पर जुड़ गया।',
    productAddFailed: 'सामान नहीं जुड़ा',
    logoutSuccess: 'Admin Logout हो गया।',
    internetError: 'इंटरनेट कनेक्शन नहीं मिला। कृपया दोबारा कोशिश करें।',
    kilo: 'किलो',
    litre: 'लीटर',
    pending: 'लंबित',
    accepted: 'स्वीकार किया गया',
    preparingStatus: 'तैयारी में',
    outForDeliveryStatus: 'डिलीवरी के लिए निकला',
    deliveredStatus: 'डिलीवर हो गया',
    cancelled: 'रद्द',
    editPriceStock: 'कीमत और स्टॉक बदलें',
    saveChanges: 'बदलाव सेव करें',
    changesSaved: 'कीमत और स्टॉक अपडेट हो गए।',
    changesFailed: 'कीमत और स्टॉक अपडेट नहीं हुए।',
    refreshStatus: 'स्टेटस देखें',
    cancelOrder: 'ऑर्डर कैंसिल करें',
    cancelReasonTitle: 'कैंसिल करने का कारण लिखें',
    cancelReasonPlaceholder: 'ऑर्डर कैंसिल करने का कारण लिखें...',
    reasonRequired: 'कृपया कैंसिल करने का कारण लिखें।',
    submitCancellation: 'कारण भेजें और कैंसिल करें',
    cancellationReason: 'कैंसिल करने का कारण',
    cancelConfirm: 'क्या आप यह ऑर्डर कैंसिल करना चाहते हैं?',
    orderCancelled: 'ऑर्डर कैंसिल हो गया।',
    cannotCancel: 'यह ऑर्डर अब कैंसिल नहीं किया जा सकता।',
    helpSupport: 'सहायता और संपर्क',
    contactWhatsApp: 'WhatsApp पर संपर्क करें',
    callSupport: 'फोन कॉल करें',
    emailSupport: 'ईमेल सहायता',
    orderHistory: 'ऑर्डर हिस्ट्री',
    customer: 'ग्राहक',
    address: 'पता',
    items: 'सामान',
    payment: 'भुगतान',
    adminOrders: 'ऑर्डर मैनेजमेंट',
    productManagement: 'सामान मैनेजमेंट',
    emailOpenError: 'ईमेल ऐप नहीं खुल पाया।',
    saveProfile: 'प्रोफाइल सेव करें',
    profileSaved: 'आपकी प्रोफाइल सेव हो गई।',
    editProfile: 'प्रोफाइल बदलें',
    deliveryAddress: 'डिलीवरी का पता',
    useHomeAddress: 'घर का पता इस्तेमाल करें',
    alternateAddress: 'दूसरा डिलीवरी पता',
    emptyCart: 'आपका कार्ट खाली है।',
    continueShopping: 'सामान खरीदें',
    removeItem: 'हटाएँ',
    subtotal: 'सामान का कुल',
    checkout: 'ऑर्डर आगे बढ़ाएँ',
    cartSaved: 'कार्ट फोन में सुरक्षित सेव रहता है।',
    profileRequired: 'ऑर्डर से पहले प्रोफाइल में नाम, मोबाइल और पता सेव करें।',
  },
  en: {
    tagline: 'Your groceries, delivered to your home!',
    online: '🟢 Online service',
    offline: '🔴 Offline service',
    home: 'Home',
    myOrders: 'My Orders',
    shopAdmin: 'Shop Admin',
    settings: 'Settings',
    profile: 'Customer Profile',
    cart: 'My Cart',
    language: 'Language',
    chooseLanguage: 'Choose your preferred language',
    savedLanguage: 'Language preference saved.',
    wait: 'Please wait...',
    orderTitle: 'Order groceries and essentials',
    serviceArea: 'Service area: Jatwara and nearby, initial 15 km',
    search: 'Search products',
    available: 'Available',
    noProduct: 'No products found.',
    deliveryInfo: 'Delivery Information',
    customerName: 'Customer name',
    mobile: '10-digit mobile number',
    fullAddress: 'Full home address',
    pinCode: '6-digit PIN Code',
    offers: 'Today’s Offers',
    offerTitle: 'Offer title',
    offerDescription: 'Offer description',
    addOffer: 'Add Offer',
    saveOffer: 'Save Offer',
    editOffer: 'Edit Offer',
    activateOffer: 'Activate Offer',
    deactivateOffer: 'Deactivate Offer',
    chooseOfferImage: 'Choose Offer Image',
    reasonView: 'View Reason',
    pinRequired: 'Enter a valid 6-digit PIN Code.',
    total: 'Total',
    paymentCod: 'Payment: Cash on Delivery (COD)',
    sendOrder: 'Place COD Order',
    orderSuccess: 'Order placed successfully!',
    orderSaved: 'Your order has been saved on the online shop server.',
    goHome: 'Go to Home',
    seeOrders: 'View My Orders',
    noOrderForPhone: 'There are no saved orders on this phone yet.',
    adminLogin: 'Shop Admin Login',
    adminId: 'Admin ID',
    adminPassword: 'Admin Password',
    adminPanel: 'Shop Admin Panel',
    orderCount: 'Total orders',
    refreshOrders: 'Refresh Orders',
    addProductTitle: 'Add New Product',
    productName: 'Product name',
    price: 'Price ₹',
    stock: 'Stock',
    addProduct: 'Add Product',
    allOrders: 'All Online Orders',
    noOrders: 'No orders have arrived yet.',
    status: 'Status',
    accept: 'Accept',
    preparing: 'Preparing',
    outForDelivery: 'Out for delivery',
    delivered: 'Mark Delivered',
    cancel: 'Cancel Order',
    shopInfo: 'Shop Information',
    logout: 'Admin Logout',
    infoIncomplete: 'Missing information',
    fillName: 'Please enter the customer name.',
    wrongMobile: 'Invalid mobile number',
    fillMobile: 'Enter a 10-digit mobile number.',
    addressIncomplete: 'Address incomplete',
    fillAddress: 'Enter the complete home address.',
    noItem: 'No product selected',
    chooseItem: 'Please select at least one product.',
    orderNotSaved: 'Order could not be saved.',
    orderSuccessTitle: '✅ Order successful!',
    orderServerSuccess: 'Your order has reached the shop server successfully.',
    orderFailed: 'Order failed',
    adminInfo: 'Enter Admin ID and Password.',
    adminFailed: 'Admin login failed.',
    adminError: 'Admin Login Error',
    success: '✅ Success',
    adminLoginSuccess: 'Admin login successful.',
    ordersNotLoaded: 'Could not load orders',
    orderUpdated: 'Order status updated.',
    updateFailed: 'Update failed',
    productInfo: 'Enter product name, price and stock.',
    productImage: 'Product photo',
    choosePhoto: 'Choose photo from phone',
    replacePhoto: 'Change photo',
    uploadFailed: 'Photo upload failed.',
    photoUploaded: 'Photo saved.',
    wrongInfo: 'Invalid information',
    priceStockError: 'Enter a valid price and stock.',
    productNotAdded: 'Product could not be added.',
    productAdded: 'New product added to the server.',
    productAddFailed: 'Could not add product',
    logoutSuccess: 'Admin logged out.',
    internetError: 'No internet connection. Please try again.',
    kilo: 'kg',
    litre: 'litre',
    pending: 'Pending',
    accepted: 'Accepted',
    preparingStatus: 'Preparing',
    outForDeliveryStatus: 'Out for delivery',
    deliveredStatus: 'Delivered',
    cancelled: 'Cancelled',
    editPriceStock: 'Edit Price and Stock',
    saveChanges: 'Save Changes',
    changesSaved: 'Price and stock updated successfully.',
    changesFailed: 'Price and stock could not be updated.',
    refreshStatus: 'Refresh Status',
    cancelOrder: 'Cancel Order',
    cancelReasonTitle: 'Enter cancellation reason',
    cancelReasonPlaceholder: 'Write why you want to cancel this order...',
    reasonRequired: 'Please enter a cancellation reason.',
    submitCancellation: 'Submit reason and cancel',
    cancellationReason: 'Cancellation reason',
    cancelConfirm: 'Do you want to cancel this order?',
    orderCancelled: 'Order cancelled.',
    cannotCancel: 'This order can no longer be cancelled.',
    helpSupport: 'Help & Support',
    contactWhatsApp: 'Contact on WhatsApp',
    callSupport: 'Call Support',
    emailSupport: 'Email Support',
    orderHistory: 'Order History',
    customer: 'Customer',
    address: 'Address',
    items: 'Items',
    payment: 'Payment',
    adminOrders: 'Order Management',
    productManagement: 'Product Management',
    emailOpenError: 'Could not open the email app.',
    saveProfile: 'Save Profile',
    profileSaved: 'Your profile has been saved.',
    editProfile: 'Edit Profile',
    deliveryAddress: 'Delivery address',
    useHomeAddress: 'Use home address',
    alternateAddress: 'Different delivery address',
    emptyCart: 'Your cart is empty.',
    continueShopping: 'Continue shopping',
    removeItem: 'Remove',
    subtotal: 'Items subtotal',
    checkout: 'Continue to checkout',
    cartSaved: 'Your cart is saved on this phone.',
    profileRequired: 'Save your name, mobile and address in Profile before ordering.',
  },
};

const productTranslations = {
  'चावल': 'Rice',
  'गेहूँ': 'Wheat',
  'आटा': 'Wheat flour',
  'चीनी': 'Sugar',
  'सरसों तेल': 'Mustard oil',
  'दाल': 'Lentils',
};

const money = value => '₹' + Number(value || 0).toFixed(0);

async function apiRequest(path, options = {}, token = '') {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    throw new Error('इंटरनेट कनेक्शन नहीं मिला। कृपया दोबारा कोशिश करें।');
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      result.message || result.error || `Server Error ${response.status}`,
    );
  }
  return result;
}

function normalizeProduct(product) {
  return {
    ...product,
    id: String(product.id),
    name: product.name || '',
    price: Number(product.price || 0),
    stock: Number(product.stock || 0),
    unit: product.unit || product.unit_name || 'किलो',
  };
}

function normalizeOrder(order) {
  return {
    ...order,
    id: String(order.id),
    customer: order.customer_name || order.customer || '',
    phone: order.mobile || order.phone || '',
    address: order.address || '',
    total: Number(order.total_amount ?? order.total ?? 0),
    itemSubtotal: order.item_subtotal ?? null,
    deliveryCharge: order.delivery_charge ?? null,
    weightSurcharge: order.weight_surcharge ?? null,
    appFee: order.app_fee ?? null,
    totalWeightKg: order.total_weight_kg ?? null,
    status: order.status || 'Pending',
    cancellationReason:
      order.cancellation_reason ||
      order.cancellationReason ||
      order.cancel_reason ||
      '',
    payment: order.payment_method || order.payment || 'COD',
    items: Array.isArray(order.items) ? order.items : [],
    createdAt: order.created_at || order.createdAt || '',
    customerOrderToken:
      order.customerOrderToken || order.customer_order_token || '',
    statusHistory: Array.isArray(order.statusHistory)
      ? order.statusHistory
      : Array.isArray(order.history)
        ? order.history
        : [],
  };
}

export default function App() {
  const [data, setData] = useState({
    products: initialProducts,
    orders: [],
    shop: {
      name: 'BILJEO – बिलेजो',
      phone: '',
      address: 'जटवारा, कुरसाकांटा, अररिया, बिहार',
    },
  });

  const [screen, setScreen] = useState('home');
  const [ordersReturnScreen, setOrdersReturnScreen] = useState('home');
  const [showSplash, setShowSplash] = useState(true);
  const [language, setLanguage] = useState('hi');
  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 1800);
    return () => clearTimeout(splashTimer);
  }, []);
  const t = key =>
    translations[language]?.[key] || translations.hi[key] || key;

  const [cart, setCart] = useState({});
  const [cartLoaded, setCartLoaded] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [deviceId, setDeviceId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pinCode, setPinCode] = useState('');

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profilePinCode, setProfilePinCode] = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [deliveryPinCode, setDeliveryPinCode] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [useAlternateAddress, setUseAlternateAddress] = useState(false);

  const [offers, setOffers] = useState([]);
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferDescription, setNewOfferDescription] = useState('');
  const [newOfferImage, setNewOfferImage] = useState(null);
  const [editingOfferId, setEditingOfferId] = useState('');
  const [search, setSearch] = useState('');
  const [editingAddressId, setEditingAddressId] = useState('');
  const [addressDraft, setAddressDraft] = useState({
    label: '', mobile: '', houseFlat: '', streetLocality: '', villageCity: '',
    postOffice: '', district: '', state: '', landmark: '', pinCode: '',
    customer_lat: null, customer_lng: null,
  });

  const [cancellationOrder, setCancellationOrder] = useState(null);
  const [cancellationReason, setCancellationReason] = useState('');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('');
  const [newImage, setNewImage] = useState(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState('');
  const [editingProducts, setEditingProducts] = useState({});

  const [adminId, setAdminId] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [businessData, setBusinessData] = useState({shops: [], entries: [], settlements: [], orderLinks: [], totals: {}, shopTotals: {}, activeCount: 0, inactiveCount: 0});
  const [newBusinessShopName, setNewBusinessShopName] = useState('');
  const [newBusinessShopAddress, setNewBusinessShopAddress] = useState('');
  const [businessPaymentDrafts, setBusinessPaymentDrafts] = useState({});
  const [businessLoading, setBusinessLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isOnline, setIsOnline] = useState(false);
  const [presenceClientId, setPresenceClientId] = useState('');

  useEffect(() => {
    loadOffers();
    let active = true;
    let interval = null;
    let appStateSubscription = null;

    async function getClientId() {
      try {
        let id = await AsyncStorage.getItem(PRESENCE_CLIENT_KEY);
        if (!id) {
          id = `rationsetu-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`;
          await AsyncStorage.setItem(PRESENCE_CLIENT_KEY, id);
        }
        if (active) setPresenceClientId(id);
        return id;
      } catch (error) {
        console.log('Presence client ID error:', error);
        return '';
      }
    }

    async function sendHeartbeat(id) {
      if (!active || !id || AppState.currentState !== 'active') return;
      try {
        const result = await apiRequest('/api/presence/heartbeat', {
          method: 'POST',
          body: JSON.stringify({client_id: id}),
        });
        if (active) setIsOnline(result.success !== false);
      } catch (error) {
        if (active) setIsOnline(false);
      }
    }

    getClientId().then(id => {
      if (!id || !active) return;
      sendHeartbeat(id);
      interval = setInterval(() => sendHeartbeat(id), HEARTBEAT_INTERVAL);
    });

    appStateSubscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active' && presenceClientId) {
        sendHeartbeat(presenceClientId);
      } else if (nextState !== 'active') {
        setIsOnline(false);
      }
    });

    return () => {
      active = false;
      if (interval) clearInterval(interval);
      appStateSubscription?.remove();
    };
  }, [presenceClientId]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const androidDeviceId = Application.getAndroidId();
        if (!androidDeviceId || !/^[a-f0-9]{16,64}$/i.test(androidDeviceId)) throw new Error('Android device identifier unavailable');
        if (active) setDeviceId(androidDeviceId);
        const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
        if (active && (savedLanguage === 'hi' || savedLanguage === 'en')) {
          setLanguage(savedLanguage);
        }

        const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);
        if (savedProfile && active) {
          const profile = JSON.parse(savedProfile);
          setProfileName(profile.name || '');
          setProfilePhone(profile.phone || '');
          setProfileAddress(profile.address || '');
          setProfilePinCode(profile.pinCode || '');
          const migratedAddresses = Array.isArray(profile.addresses) && profile.addresses.length
            ? profile.addresses
            : profile.address
              ? [{ id: 'home', label: 'घर', address: profile.address, pinCode: profile.pinCode || '' }]
              : [];
          setSavedAddresses(migratedAddresses);
          setSelectedAddressId(profile.selectedAddressId || (migratedAddresses[0]?.id || ''));
          setName(profile.name || '');
          setPhone(profile.phone || '');
          setAddress(profile.address || '');
          setPinCode(profile.pinCode || '');
        }

        const savedCart = await AsyncStorage.getItem(CART_KEY);
        if (savedCart && active) {
          const parsedCart = JSON.parse(savedCart);
          if (parsedCart && typeof parsedCart === 'object') {
            setCart(parsedCart);
          }
        }
        if (active) setCartLoaded(true);

        const saved = await AsyncStorage.getItem(KEY);
        if (saved && active) {
          const parsed = JSON.parse(saved);
          setData(previous => ({
            ...previous,
            ...parsed,
            products: previous.products,
            orders: Array.isArray(parsed.orders)
              ? parsed.orders.map(normalizeOrder)
              : previous.orders,
          }));
        }
        try {
          const localBackupText = await AsyncStorage.getItem(KEY);
          const localBackup = localBackupText ? JSON.parse(localBackupText) : {};
          const claimableOrders = Array.isArray(localBackup.orders)
            ? localBackup.orders.filter(order => order.id && (order.customerOrderToken || order.customer_order_token))
                .map(order => ({id:String(order.id),customer_order_token:order.customerOrderToken || order.customer_order_token}))
            : [];
          if (claimableOrders.length) {
            await apiRequest('/api/device/claim-orders', {
              method:'POST', headers:{'x-device-id':androidDeviceId},
              body:JSON.stringify({orders:claimableOrders}),
            });
          }
          const restored = await apiRequest('/api/device/orders', {headers: {'x-device-id': androidDeviceId}});
          if (active && restored.success && Array.isArray(restored.orders)) {
            setData(previous => {
              const local = new Map(previous.orders.map(order => [String(order.id), order]));
              return {...previous, orders: restored.orders.map(raw => {
                const remote = normalizeOrder(raw), old = local.get(String(raw.id));
                return {...old, ...remote, customerOrderToken: remote.customerOrderToken || old?.customerOrderToken || ''};
              })};
            });
          }
          const addressResult = await apiRequest('/api/device/addresses', {headers: {'x-device-id': androidDeviceId}});
          if (active && addressResult.success && Array.isArray(addressResult.addresses)) {
            const addresses = addressResult.addresses.map(item => ({id:String(item.id),label:item.label,address:item.address,pinCode:String(item.pin_code || ''),customer_lat:item.customer_lat,customer_lng:item.customer_lng,details:parseAddressDetails({label:item.label,address:item.address,pinCode:String(item.pin_code || ''),customer_lat:item.customer_lat,customer_lng:item.customer_lng})}));
            setSavedAddresses(addresses);
            setSelectedAddressId(addresses[0]?.id || '');
            const rawProfile = await AsyncStorage.getItem(PROFILE_KEY);
            const profile = rawProfile ? JSON.parse(rawProfile) : {};
            const restoredSelection = addresses.some(item => item.id === profile.selectedAddressId)
              ? profile.selectedAddressId : (addresses[0]?.id || '');
            const selectedRestoredAddress = addresses.find(item => item.id === restoredSelection) || addresses[0];
            const nextProfile = {...profile,addresses,selectedAddressId:restoredSelection,
              address:profile.address || selectedRestoredAddress?.address || '',
              pinCode:profile.pinCode || selectedRestoredAddress?.pinCode || ''};
            await AsyncStorage.setItem(PROFILE_KEY,JSON.stringify(nextProfile));
            if (active) {
              setProfileAddress(nextProfile.address);
              setProfilePinCode(nextProfile.pinCode);
              setAddress(nextProfile.address);
              setPinCode(nextProfile.pinCode);
              setSelectedAddressId(restoredSelection);
            }
          }
        } catch (syncError) { console.log('Device backup restore error:', syncError.message); }
        if (active) setDataLoaded(true);
      } catch (error) {
        console.log('Local storage read error:', error);
        if (active) {
          setCartLoaded(true);
          setDataLoaded(true);
        }
      }

      try {
        const result = await apiRequest('/api/products');
        if (active && result.success && Array.isArray(result.products)) {
          setData(previous => ({
            ...previous,
            products: result.products.map(normalizeProduct),
          }));
          setApiError('');
        }
      } catch (error) {
        if (active) setApiError(error.message);
      }
    }

    initialize();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dataLoaded) return;
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(error =>
      console.log('Storage save error:', error),
    );
  }, [data, dataLoaded]);

  useEffect(() => {
    AsyncStorage.setItem(LANGUAGE_KEY, language).catch(error =>
      console.log('Language save error:', error),
    );
  }, [language]);

  useEffect(() => {
    if (!cartLoaded) return;

    AsyncStorage.setItem(CART_KEY, JSON.stringify(cart)).catch(error =>
      console.log('Cart save error:', error),
    );
  }, [cart, cartLoaded]);

  useEffect(() => {
    if (!cartLoaded || !dataLoaded || !data.products.length) return;

    setCart(previous => {
      let changed = false;
      const next = {...previous};
      const normalizeName = value =>
        String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');

      Object.entries(previous).forEach(([savedId, rawQuantity]) => {
        const quantity = Number(rawQuantity);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          delete next[savedId];
          changed = true;
          return;
        }

        const currentProduct = data.products.find(
          product => String(product.id) === String(savedId),
        );
        if (currentProduct) return;

        const legacyProduct = initialProducts.find(
          product =>
            String(product.id) === String(savedId) ||
            normalizeName(product.name) === normalizeName(savedId),
        );
        if (!legacyProduct) return;

        const matchingProduct = data.products.find(
          product => normalizeName(product.name) === normalizeName(legacyProduct.name),
        );
        if (!matchingProduct) return;

        const currentQuantity = Number(next[matchingProduct.id] || 0);
        next[matchingProduct.id] = Math.max(currentQuantity, quantity);
        delete next[savedId];
        changed = true;
      });

      return changed ? next : previous;
    });
  }, [cartLoaded, dataLoaded, data.products]);

  const items = useMemo(
    () =>
      data.products.filter(product =>
        product.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [data.products, search],
  );

  const total = Object.entries(cart).reduce((sum, [id, quantity]) => {
    const product = data.products.find(item => item.id === id);
    return sum + (product ? product.price * quantity : 0);
  }, 0);

  const cartCount = Object.values(cart).reduce(
    (sum, quantity) => sum + Number(quantity || 0),
    0,
  );

  const productLabel = product =>
    language === 'en'
      ? productTranslations[product.name] || product.name
      : product.name;

  const unitLabel = unit => {
    if (language === 'en') {
      if (unit === 'किलो' || unit === 'kg') return t('kilo');
      if (unit === 'लीटर' || unit === 'litre' || unit === 'liter') {
        return t('litre');
      }
    }
    return unit;
  };

  const statusLabel = status => {
    const labels = {
      Pending: 'pending',
      Accepted: 'accepted',
      Preparing: 'preparingStatus',
      'Out for Delivery': 'outForDeliveryStatus',
      Delivered: 'deliveredStatus',
      Cancelled: 'cancelled',
    };
    return labels[status] ? t(labels[status]) : status;
  };

  const button = (label, onPress, primary = false, disabled = false) => (
    <TouchableOpacity
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        primary && styles.primary,
        disabled && {opacity: 0.5},
      ]}>
      <Text style={[styles.btnText, primary && styles.primaryText]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const field = (
    value,
    onChangeText,
    placeholder,
    keyboardType = 'default',
    secureTextEntry = false,
  ) => (
    <TextInput
      value={String(value ?? '')}
      onChangeText={onChangeText}
      placeholder={placeholder}
      keyboardType={keyboardType}
      secureTextEntry={secureTextEntry}
      style={styles.input}
      placeholderTextColor="#8193a5"
    />
  );


  const header = (
    <View style={screen === 'home' ? styles.homeHeader : styles.header}>
      {screen === 'home' ? (
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            style={styles.homeIconButton}
            onPress={() => setScreen('cart')}
            accessibilityLabel={language === 'en' ? 'Cart' : 'कार्ट'}>
            <View style={styles.cartIconShape}>
              <View style={styles.cartHandle} />
              <View style={styles.cartBasket} />
              <View style={styles.cartWheelRow}>
                <View style={styles.cartWheel} />
                <View style={styles.cartWheel} />
              </View>
            </View>
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.homeIconButton}
            onPress={() => setScreen('profile')}
            accessibilityLabel={language === 'en' ? 'Profile' : 'प्रोफाइल'}>
            <View style={styles.profileIcon}>
              <View style={styles.profileHead} />
              <View style={styles.profileBody} />
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.brand}>BILJEO (बिलेजो)</Text>
          <Text style={styles.sub}>{t('tagline')}</Text>
          <Text style={styles.connection}>
            {isOnline ? t('online') : t('offline')}
          </Text>
        </>
      )}
    </View>
  );
function changeQuantity(id, difference) {
    const product = data.products.find(item => item.id === id);
    if (!product) return;

    setCart(previous => {
      const current = previous[id] || 0;
      const next = Math.max(0, Math.min(product.stock, current + difference));
      const updated = {...previous};
      if (next === 0) {
        delete updated[id];
      } else {
        updated[id] = next;
      }
      return updated;
    });
  }

  function removeCartItem(id) {
    setCart(previous => {
      const updated = {...previous};
      delete updated[id];
      return updated;
    });
  }

  async function saveDeviceAddress(addressText, pinText, label, location = {}) {
    if (!deviceId) throw new Error('फोन की पहचान तैयार नहीं है। ऐप दोबारा खोलें।');
    const result = await apiRequest('/api/device/addresses', {
      method:'POST', headers:{'x-device-id':deviceId},
      body:JSON.stringify({address:addressText,pin_code:pinText,label,
        customer_lat:location.customer_lat ?? null,customer_lng:location.customer_lng ?? null}),
    });
    if (!result.success || !result.address) throw new Error(result.message || 'पता सेव नहीं हो पाया।');
    return {address: result.address, alreadySaved: Boolean(result.already_saved)};
  }

  function updateAddressDraft(key, value) {
    setAddressDraft(previous => ({...previous, [key]: value}));
  }

  function addressDetailsText(details) {
    return [
      `Mobile: ${details.mobile.trim()}`,
      `House/Flat: ${details.houseFlat.trim()}`,
      `Street/Locality: ${details.streetLocality.trim()}`,
      `Village/City: ${details.villageCity.trim()}`,
      `Post Office: ${details.postOffice.trim()}`,
      `District: ${details.district.trim()}`,
      `State: ${details.state.trim()}`,
      `Landmark: ${details.landmark.trim() || '-'}`,
    ].join('\\n');
  }

  function parseAddressDetails(item) {
    const parsed = {
      label: item.label || '', mobile: profilePhone || '',
      houseFlat: '', streetLocality: item.address || '', villageCity: '',
      postOffice: '', district: '', state: '', landmark: '',
      pinCode: String(item.pinCode || ''),
      customer_lat: item.customer_lat ?? null, customer_lng: item.customer_lng ?? null,
    };
    const keyMap = {'Mobile':'mobile','House/Flat':'houseFlat','Street/Locality':'streetLocality','Village/City':'villageCity','Post Office':'postOffice','District':'district','State':'state','Landmark':'landmark'};
    let matched = 0;
    String(item.address || '').split(/\\r?\\n/).forEach(line => {
      const colon = line.indexOf(':');
      if (colon < 0) return;
      const key = line.slice(0, colon).trim();
      if (keyMap[key]) {
        const value = line.slice(colon + 1).trim();
        parsed[keyMap[key]] = value === '-' ? '' : value;
        matched += 1;
      }
    });
    if (matched === 0) parsed.streetLocality = item.address || '';
    return parsed;
  }

  function startNewAddress() {
    setEditingAddressId('');
    setAddressDraft({
      label: language === 'en' ? 'Home' : 'घर', mobile: profilePhone || '',
      houseFlat: '', streetLocality: '', villageCity: '', postOffice: '',
      district: '', state: '', landmark: '', pinCode: '',
      customer_lat: null, customer_lng: null,
    });
    setScreen('addAddress');
  }

  async function saveAdditionalAddress() {
    const details = {...addressDraft};
    details.mobile = String(details.mobile || '').replace(/\\D/g, '').slice(0, 10);
    details.pinCode = String(details.pinCode || '').replace(/\\D/g, '').slice(0, 6);
    const required = ['label','mobile','houseFlat','streetLocality','villageCity','postOffice','district','state'];
    const missing = required.find(key => !String(details[key] || '').trim());
    if (missing || !/^[0-9]{10}$/.test(details.mobile)) {
      Alert.alert(language === 'en' ? 'Information incomplete' : 'जानकारी अधूरी',
        language === 'en' ? 'Enter label, 10-digit mobile, house/flat, street/locality, village/city, post office, district and state.' : 'नाम/लेबल, 10 अंकों का मोबाइल, मकान/फ्लैट, गली/मोहल्ला, गांव/शहर, पोस्ट ऑफिस, जिला और राज्य भरें।');
      return;
    }
    if (!/^[0-9]{6}$/.test(details.pinCode)) {
      Alert.alert(t('pinRequired'), language === 'en' ? 'Enter a 6-digit PIN for this address.' : 'इस पते का 6 अंकों का PIN भरें।');
      return;
    }
    const cleanAddress = addressDetailsText(details);
    const normalizedAddress = cleanAddress.toLowerCase().replace(/\\s+/g, ' ');
    const duplicate = savedAddresses.find(item =>
      String(item.id) !== String(editingAddressId) &&
      item.address.trim().toLowerCase().replace(/\\s+/g, ' ') === normalizedAddress &&
      String(item.pinCode || '') === details.pinCode
    );
    if (duplicate) {
      Alert.alert(language === 'en' ? 'Address already saved' : 'पता पहले से सेव है',
        language === 'en' ? 'This address has already been saved.' : 'यह पता पहले से सेव है।');
      return;
    }
    try {
      const oldAddress = savedAddresses.find(item => String(item.id) === String(editingAddressId));
      let location = details.customer_lat != null && details.customer_lng != null
        ? {customer_lat: details.customer_lat, customer_lng: details.customer_lng}
        : oldAddress?.customer_lat != null && oldAddress?.customer_lng != null
          ? {customer_lat: oldAddress.customer_lat, customer_lng: oldAddress.customer_lng}
          : null;
      if (!location) location = await getCustomerLocation();

      let serverAddress;
      if (editingAddressId) {
        const result = await apiRequest('/api/device/addresses/' + encodeURIComponent(editingAddressId), {
          method: 'PUT', headers: {'x-device-id': deviceId},
          body: JSON.stringify({address: cleanAddress, pin_code: details.pinCode, label: details.label.trim(), ...location}),
        });
        if (!result.success || !result.address) throw new Error(result.message || 'पता अपडेट नहीं हो पाया।');
        serverAddress = result.address;
      } else {
        const result = await saveDeviceAddress(cleanAddress, details.pinCode, details.label.trim(), location);
        if (result.alreadySaved) {
          Alert.alert(language === 'en' ? 'Address already saved' : 'पता पहले से सेव है',
            language === 'en' ? 'This address has already been saved.' : 'यह पता पहले से सेव है।');
          return;
        }
        serverAddress = result.address;
      }
      const savedAddress = {
        id: String(serverAddress.id), label: serverAddress.label || details.label.trim(),
        address: serverAddress.address || cleanAddress,
        pinCode: String(serverAddress.pin_code || details.pinCode),
        customer_lat: serverAddress.customer_lat ?? location.customer_lat,
        customer_lng: serverAddress.customer_lng ?? location.customer_lng,
        details: {...details, customer_lat: location.customer_lat, customer_lng: location.customer_lng},
      };
      const nextAddresses = editingAddressId
        ? savedAddresses.map(item => String(item.id) === String(editingAddressId) ? savedAddress : item)
        : [...savedAddresses, savedAddress];
      const wasEditing = Boolean(editingAddressId);
      const profile = {
        name: profileName.trim(), phone: profilePhone.replace(/\\D/g, ''),
        address: profileAddress.trim(), pinCode: profilePinCode.trim(),
        addresses: nextAddresses, selectedAddressId: savedAddress.id,
      };
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      const gpsKey = `rationsetu_customer_home_location_v1:${profile.phone}:${normalizedAddress}:${details.pinCode}`;
      await AsyncStorage.setItem(gpsKey, JSON.stringify(location));
      setSavedAddresses(nextAddresses);
      setSelectedAddressId(savedAddress.id);
      setEditingAddressId('');
      setAddressDraft({label:'',mobile:profilePhone,houseFlat:'',streetLocality:'',villageCity:'',postOffice:'',district:'',state:'',landmark:'',pinCode:'',customer_lat:null,customer_lng:null});
      setScreen('addresses');
      Alert.alert(t('success'), wasEditing
        ? (language === 'en' ? 'Address updated successfully.' : 'पता सफलतापूर्वक अपडेट हो गया।')
        : (language === 'en' ? 'Address and GPS saved successfully.' : 'पता और GPS सफलतापूर्वक सेव हो गए।'));
    } catch (error) {
      const duplicateError = /duplicate|already exists|unique constraint|23505/i.test(error.message || '');
      Alert.alert(duplicateError ? (language === 'en' ? 'Address already saved' : 'पता पहले से सेव है') : t('updateFailed'), error.message);
    }
  }

  function openAddressEditor(item) {
    setEditingAddressId(String(item.id));
    setAddressDraft(item.details
      ? {...item.details, label:item.label || item.details.label, pinCode:String(item.pinCode || item.details.pinCode || '')}
      : parseAddressDetails(item));
    setScreen('addAddress');
  }

  async function deleteSavedAddress(item) {
    if (!item?.id || String(item.id) === String(selectedAddressId)) {
      Alert.alert(language === 'en' ? 'Current address protected' : 'वर्तमान पता सुरक्षित है',
        language === 'en' ? 'The current address cannot be deleted.' : 'वर्तमान पते को डिलीट नहीं किया जा सकता।');
      return;
    }
    try {
      const result = await apiRequest('/api/device/addresses/' + encodeURIComponent(item.id), {
        method: 'DELETE', headers: {'x-device-id': deviceId},
      });
      if (!result.success) throw new Error(result.message || 'पता डिलीट नहीं हुआ।');
      const nextAddresses = savedAddresses.filter(entry => String(entry.id) !== String(item.id));
      setSavedAddresses(nextAddresses);
      const profileText = await AsyncStorage.getItem(PROFILE_KEY);
      const profile = profileText ? JSON.parse(profileText) : {};
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify({...profile, addresses: nextAddresses}));
      Alert.alert(t('success'), language === 'en' ? 'Address deleted.' : 'पता डिलीट हो गया।');
    } catch (error) {
      Alert.alert(language === 'en' ? 'Delete failed' : 'डिलीट नहीं हुआ', error.message);
    }
  }

  async function selectSavedAddress(addressId) {
    setSelectedAddressId(addressId);
    const chosen = savedAddresses.find(item => item.id === addressId);
    if (!chosen) return;
    const profile = {
      name: profileName.trim(),
      phone: profilePhone.replace(/\D/g, ''),
      address: profileAddress.trim(),
      pinCode: profilePinCode.trim(),
      addresses: savedAddresses,
      selectedAddressId: addressId,
    };
    try {
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (error) {
      console.log('Selected address save error:', error.message);
    }
  }

  function openPrimaryAddressEditor() {
    const normalize = value =>
      String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const homeAddress = savedAddresses.find(item =>
      normalize(item.address) === normalize(profileAddress) &&
      String(item.pinCode || '') === String(profilePinCode || ''),
    );
    const source = homeAddress || {
      id: '',
      label: language === 'en' ? 'Home' : 'घर',
      address: profileAddress,
      pinCode: profilePinCode,
    };
    const parsed = source.details
      ? {...source.details}
      : parseAddressDetails(source);

    setEditingAddressId(homeAddress ? String(homeAddress.id) : '');
    setAddressDraft({
      ...parsed,
      label: source.label || parsed.label || (language === 'en' ? 'Home' : 'घर'),
      mobile: profilePhone || parsed.mobile || '',
      pinCode: String(source.pinCode || parsed.pinCode || profilePinCode || ''),
      customer_lat: source.customer_lat ?? parsed.customer_lat ?? null,
      customer_lng: source.customer_lng ?? parsed.customer_lng ?? null,
    });
    setScreen('customerDetails');
  }

  function updatePrimaryAddressDraft(key, value) {
    const addressFields = [
      'houseFlat', 'streetLocality', 'villageCity', 'postOffice',
      'district', 'state', 'landmark', 'pinCode',
    ];
    setAddressDraft(previous => ({
      ...previous,
      [key]: value,
      ...(addressFields.includes(key)
        ? {customer_lat: null, customer_lng: null}
        : {}),
    }));
  }

  async function saveCustomerProfile() {
    const cleanName = profileName.trim();
    const cleanPhone = String(addressDraft.mobile || profilePhone || '').replace(/\D/g, '').slice(0, 10);
    const details = {
      ...addressDraft,
      label: String(addressDraft.label || '').trim(),
      mobile: cleanPhone,
      pinCode: String(addressDraft.pinCode || '').replace(/\D/g, '').slice(0, 6),
    };
    const required = [
      'label', 'mobile', 'houseFlat', 'streetLocality',
      'villageCity', 'postOffice', 'district', 'state',
    ];
    const missing = required.find(key => !String(details[key] || '').trim());

    if (!cleanName) {
      Alert.alert(t('infoIncomplete'), t('fillName'));
      return;
    }
    if (missing || !/^[0-9]{10}$/.test(cleanPhone)) {
      Alert.alert(
        language === 'en' ? 'Information incomplete' : 'जानकारी अधूरी',
        language === 'en'
          ? 'Enter address label, 10-digit mobile, house/flat, street/locality, village/city, post office, district and state.'
          : 'पते का नाम, 10 अंकों का मोबाइल, मकान/फ्लैट, गली/मोहल्ला, गांव/शहर, पोस्ट ऑफिस, जिला और राज्य भरें।',
      );
      return;
    }
    if (!/^[0-9]{6}$/.test(details.pinCode)) {
      Alert.alert(t('pinRequired'), language === 'en' ? 'Enter a valid 6-digit PIN Code.' : 'सही 6 अंकों का PIN Code भरें।');
      return;
    }

    const cleanAddress = addressDetailsText(details);
    const normalize = value =>
      String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const normalizedAddress = normalize(cleanAddress);
    const oldHome = savedAddresses.find(item =>
      normalize(item.address) === normalize(profileAddress) &&
      String(item.pinCode || '') === String(profilePinCode || ''),
    );
    const duplicate = savedAddresses.find(item =>
      String(item.id) !== String(oldHome?.id || '') &&
      normalize(item.address) === normalizedAddress &&
      String(item.pinCode || '') === details.pinCode,
    );
    if (duplicate) {
      Alert.alert(
        language === 'en' ? 'Address already saved' : 'पता पहले से सेव है',
        language === 'en'
          ? 'This same address already exists in your saved addresses. Select it instead of saving a duplicate.'
          : 'यह पता दूसरे पते में पहले से सेव है। डुप्लिकेट बनाने के बजाय उसी सेव पते को चुनें।',
      );
      return;
    }

    try {
      const addressUnchanged =
        normalize(profileAddress) === normalizedAddress &&
        String(profilePinCode || '') === details.pinCode;
      let location =
        details.customer_lat != null && details.customer_lng != null
          ? {customer_lat: Number(details.customer_lat), customer_lng: Number(details.customer_lng)}
          : null;

      if (!location && addressUnchanged && oldHome?.customer_lat != null && oldHome?.customer_lng != null) {
        location = {
          customer_lat: Number(oldHome.customer_lat),
          customer_lng: Number(oldHome.customer_lng),
        };
      }

      const gpsKey = 'rationsetu_customer_home_location_v1:' + cleanPhone + ':' + normalizedAddress + ':' + details.pinCode;
      const legacyGpsKey = 'rationsetu_customer_home_location_v1:' + cleanPhone + ':' + normalizedAddress;
      if (!location) {
        const savedGpsText =
          (await AsyncStorage.getItem(gpsKey)) ||
          (await AsyncStorage.getItem(legacyGpsKey));
        if (savedGpsText) {
          try {
            const savedGps = JSON.parse(savedGpsText);
            if (Number.isFinite(Number(savedGps.customer_lat)) && Number.isFinite(Number(savedGps.customer_lng))) {
              location = {
                customer_lat: Number(savedGps.customer_lat),
                customer_lng: Number(savedGps.customer_lng),
              };
            }
          } catch (_) {}
        }
      }
      if (!location) location = await getCustomerLocation();

      let serverAddress;
      const oldHomeId = String(oldHome?.id || editingAddressId || '');
      const canUpdateExisting =
        oldHomeId &&
        oldHomeId !== 'home' &&
        !oldHomeId.startsWith('home-');

      if (canUpdateExisting) {
        const result = await apiRequest('/api/device/addresses/' + encodeURIComponent(oldHomeId), {
          method: 'PUT',
          headers: {'x-device-id': deviceId},
          body: JSON.stringify({
            address: cleanAddress,
            pin_code: details.pinCode,
            label: details.label,
            ...location,
          }),
        });
        if (!result.success || !result.address) {
          throw new Error(result.message || 'घर का पता अपडेट नहीं हो पाया।');
        }
        serverAddress = result.address;
      } else {
        const result = await saveDeviceAddress(cleanAddress, details.pinCode, details.label, location);
        if (!result.address) throw new Error('घर का पता सेव नहीं हो पाया।');
        serverAddress = result.address;
      }

      const savedHome = {
        id: String(serverAddress.id),
        label: serverAddress.label || details.label,
        address: serverAddress.address || cleanAddress,
        pinCode: String(serverAddress.pin_code || details.pinCode),
        customer_lat: serverAddress.customer_lat ?? location.customer_lat,
        customer_lng: serverAddress.customer_lng ?? location.customer_lng,
        details: {
          ...details,
          customer_lat: location.customer_lat,
          customer_lng: location.customer_lng,
        },
      };

      const nextAddresses = oldHome
        ? savedAddresses.map(item =>
            String(item.id) === String(oldHome.id) ? savedHome : item,
          )
        : savedAddresses.some(item => String(item.id) === savedHome.id)
          ? savedAddresses.map(item => String(item.id) === savedHome.id ? savedHome : item)
          : [...savedAddresses, savedHome];

      const currentSelectionStillExists = nextAddresses.some(
        item => String(item.id) === String(selectedAddressId),
      );
      const nextSelectedAddressId = currentSelectionStillExists
        ? String(selectedAddressId)
        : savedHome.id;

      const profile = {
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        pinCode: details.pinCode,
        addresses: nextAddresses,
        selectedAddressId: nextSelectedAddressId,
      };

      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      await AsyncStorage.setItem(gpsKey, JSON.stringify(location));

      setProfileName(cleanName);
      setProfilePhone(cleanPhone);
      setProfileAddress(cleanAddress);
      setProfilePinCode(details.pinCode);
      setName(cleanName);
      setPhone(cleanPhone);
      setAddress(cleanAddress);
      setPinCode(details.pinCode);
      setSavedAddresses(nextAddresses);
      setSelectedAddressId(nextSelectedAddressId);
      setAddressDraft({
        ...details,
        customer_lat: location.customer_lat,
        customer_lng: location.customer_lng,
      });
      setEditingAddressId('');
      setScreen('currentAddress');

      Alert.alert(
        t('success'),
        language === 'en'
          ? 'Home address and its GPS location have been saved successfully.'
          : 'घर का पूरा पता और उसकी GPS लोकेशन सफलतापूर्वक सेव हो गई।',
      );
    } catch (error) {
      Alert.alert(t('updateFailed'), error.message || 'घर का पता सेव नहीं हो पाया।');
    }
  }

    async function getCustomerLocation() {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        throw new Error(
          language === 'en'
            ? 'Location permission is required to place an order.'
            : 'ऑर्डर करने के लिए लोकेशन की अनुमति देना जरूरी है।',
        );
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        customer_lat: position.coords.latitude,
        customer_lng: position.coords.longitude,
      };
    }   async function loadOffers() {
      try {
        const result = await apiRequest('/api/offers');

        if (result.success && Array.isArray(result.offers)) {
          setOffers(result.offers);
        }
      } catch (error) {
        console.log('Offers load error:', error.message);
      }
    }

    async function loadAdminOffers(token = adminToken) {
      if (!token) return;

      try {
        const result = await apiRequest('/api/admin/offers', {}, token);

        if (result.success && Array.isArray(result.offers)) {
          setOffers(result.offers);
        }
      } catch (error) {
        Alert.alert(t('ordersNotLoaded'), error.message);
      }
    }

    async function uploadOfferImage(photo) {
      if (!photo?.uri) throw new Error(t('uploadFailed'));

      const form = new FormData();
      form.append('file', {
        uri: photo.uri,
        name: photo.fileName || `offer-${Date.now()}.jpg`,
        type: photo.mimeType || 'image/jpeg',
      });

      const response = await fetch(
        `${API_BASE_URL}/api/admin/offers/upload-image`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          body: form,
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.message || result.error || t('uploadFailed'));
      }

      const imageUrl = result.image_url || result.url;
      if (!imageUrl) throw new Error(t('uploadFailed'));

      return imageUrl;
    }

    async function chooseOfferPhoto() {
      const photo = await chooseProductImage();
      if (photo) setNewOfferImage(photo);
    }

    async function saveOffer() {
      if (!newOfferTitle.trim()) {
        Alert.alert(t('infoIncomplete'), t('offerTitle'));
        return;
      }

      if (!adminToken) {
        Alert.alert(t('adminError'), t('adminFailed'));
        return;
      }

      setLoading(true);

      try {
        let imageUrl = newOfferImage?.uri
          ? await uploadOfferImage(newOfferImage)
          : '';

        const existingOffer = offers.find(
          item => String(item.id) === String(editingOfferId),
        );

        if (!imageUrl && existingOffer) {
          imageUrl = existingOffer.image_url || '';
        }

        const payload = {
          title: newOfferTitle.trim(),
          description: newOfferDescription.trim(),
          image_url: imageUrl,
        };

        const isEditing = Boolean(editingOfferId);

        const result = await apiRequest(
          isEditing
            ? `/api/admin/offers/${encodeURIComponent(editingOfferId)}`
            : '/api/admin/offers',
          {
            method: isEditing ? 'PATCH' : 'POST',
            body: JSON.stringify(payload),
          },
          adminToken,
        );

        if (!result.success || !result.offer) {
          throw new Error(result.message || t('uploadFailed'));
        }

        setOffers(previous =>
          isEditing
            ? previous.map(item =>
                String(item.id) === String(result.offer.id)
                  ? result.offer
                  : item,
              )
            : [result.offer, ...previous],
        );

        setNewOfferTitle('');
        setNewOfferDescription('');
        setNewOfferImage(null);
        setEditingOfferId('');

        Alert.alert(t('success'), t('changesSaved'));
      } catch (error) {
        Alert.alert(t('uploadFailed'), error.message);
      } finally {
        setLoading(false);
      }
    }

    function startEditOffer(offer) {
      setEditingOfferId(String(offer.id));
      setNewOfferTitle(offer.title || '');
      setNewOfferDescription(offer.description || '');
      setNewOfferImage(null);
    }

    async function toggleOffer(offer) {
      if (!adminToken || !offer?.id) return;

      try {
        const result = await apiRequest(
          `/api/admin/offers/${encodeURIComponent(offer.id)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              is_active: !offer.is_active,
            }),
          },
          adminToken,
        );

        if (!result.success || !result.offer) {
          throw new Error(result.message || t('changesFailed'));
        }

        setOffers(previous =>
          previous.map(item =>
            String(item.id) === String(offer.id)
              ? result.offer
              : item,
          ),
        );

        Alert.alert(t('success'), t('changesSaved'));
      } catch (error) {
        Alert.alert(t('changesFailed'), error.message);
      }
    }

    async function placeOrder() {
      if (loading) return;

      const customerName = profileName.trim();
      const customerPhone = profilePhone.trim();
      const selectedSavedAddress = savedAddresses.find(item => item.id === selectedAddressId);
      const customerAddress = useAlternateAddress
        ? deliveryAddress.trim()
        : selectedSavedAddress?.address || profileAddress.trim();
      const customerPin = useAlternateAddress ? deliveryPinCode.trim() : (selectedSavedAddress?.pinCode || profilePinCode.trim());

      if (!customerName) {
        Alert.alert(t('infoIncomplete'), t('fillName'));
        setScreen('profile');
        return;
      }

      if (!/^[0-9]{10}$/.test(customerPhone)) {
        Alert.alert(t('wrongMobile'), t('fillMobile'));
        setScreen('profile');
        return;
      }

      if (!customerAddress) {
        Alert.alert(t('addressIncomplete'), t('fillAddress'));
        setScreen('profile');
        return;
      }

      if (!/^[0-9]{6}$/.test(customerPin)) {
        Alert.alert(
          t('addressIncomplete'),
          language === 'en'
            ? 'Enter a valid 6-digit PIN Code in your Profile.'
            : 'प्रोफाइल में सही 6 अंकों का PIN Code भरें।',
        );
        setScreen('profile');
        return;
      }

      const selectedItems = Object.entries(cart)
        .filter(
          ([id, quantity]) =>
            quantity > 0 &&
            data.products.some(product => product.id === id),
        )
        .map(([id, quantity]) => {
          const product = data.products.find(item => item.id === id);

          return {
            name: product.name,
            price: product.price,
            qty: quantity,
            unit: product.unit,
          };
        });

      if (!selectedItems.length) {
        Alert.alert(t('noItem'), t('chooseItem'));
        return;
      }

      const orderTotal = selectedItems.reduce(
        (sum, item) => sum + item.price * item.qty,
        0,
      );

      setLoading(true);

      try {

const cleanPhone = customerPhone.replace(/\D/g, '');
const cleanAddress = customerAddress.trim().toLowerCase().replace(/\s+/g, ' ');
const addressLocationKey =
  `rationsetu_customer_home_location_v1:${cleanPhone}:${cleanAddress}:${customerPin}`;
const legacyAddressLocationKey =
  `rationsetu_customer_home_location_v1:${cleanPhone}:${cleanAddress}`;

const locationSavedAddress = savedAddresses.find(item =>
  item.address.trim().toLowerCase().replace(/\s+/g,' ') === cleanAddress &&
  String(item.pinCode || '') === customerPin
);
const savedLocationText =
  (await AsyncStorage.getItem(addressLocationKey)) ||
  (await AsyncStorage.getItem(legacyAddressLocationKey)) ||
  (locationSavedAddress?.customer_lat != null && locationSavedAddress?.customer_lng != null
    ? JSON.stringify({customer_lat:locationSavedAddress.customer_lat,customer_lng:locationSavedAddress.customer_lng})
    : null);
let savedLocation = null;

if (savedLocationText) {
  try {
    savedLocation = JSON.parse(savedLocationText);
  } catch (error) {
    savedLocation = null;
  }
}

let customerLocation;
if (
  savedLocation &&
  Number.isFinite(Number(savedLocation.customer_lat)) &&
  Number.isFinite(Number(savedLocation.customer_lng)) &&
  savedLocation.customer_lat !== null &&
  savedLocation.customer_lng !== null
) {
  customerLocation = {
    customer_lat: Number(savedLocation.customer_lat),
    customer_lng: Number(savedLocation.customer_lng),
  };
} else {
  customerLocation = await getCustomerLocation();
  await AsyncStorage.setItem(
    addressLocationKey,
    JSON.stringify(customerLocation),
  );
}


        if (!deviceId) throw new Error('फोन की पहचान तैयार नहीं है। कृपया ऐप दोबारा खोलें।');
        const result = await apiRequest('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            customer_name: customerName,
            mobile: customerPhone,
            address: customerAddress,
            pin_code: customerPin,
            items: selectedItems,
            total_amount: orderTotal,
            customer_lat: customerLocation.customer_lat,
            customer_lng: customerLocation.customer_lng,
            device_id: deviceId,
          }),
        });

        if (!result.success || !result.order) {
          throw new Error(result.message || t('orderNotSaved'));
        }

        try { await saveDeviceAddress(customerAddress,customerPin,'सेव पता',customerLocation); }
        catch(addressError) { console.log('Address backup error:',addressError.message); }
        const savedOrder = normalizeOrder({
          ...result.order,
          customer_name: result.order.customer_name || customerName,
          mobile: result.order.mobile || customerPhone,
          address: result.order.address || customerAddress,
          items: result.order.items || selectedItems,
          total_amount: result.order.total_amount ?? orderTotal,
          customer_order_token:
            result.customer_order_token ||
            result.order.customer_order_token,
        });

        const nextData = {
          ...data,
          orders: [
            savedOrder,
            ...data.orders.filter(order => order.id !== savedOrder.id),
          ],
        };
        await AsyncStorage.setItem(KEY, JSON.stringify(nextData));
        setData(nextData);

        setCart({});
        await AsyncStorage.setItem(CART_KEY, JSON.stringify({}));

        setScreen('success');
        Alert.alert(t('orderSuccessTitle'), t('orderServerSuccess'));
      } catch (error) {
        Alert.alert(t('orderFailed'), error.message);
      } finally {
        setLoading(false);
      }
    }

    function renderBillingBreakdown(order) {
      const items = Array.isArray(order.items) ? order.items : [];

      const savedItemSubtotal =
        order.itemSubtotal !== null &&
        order.itemSubtotal !== undefined
          ? Number(order.itemSubtotal)
          : items.reduce(
              (sum, item) =>
                sum +
                Number(item.price || 0) * Number(item.qty || 0),
              0,
            );

      const hasSavedCharges =
        order.deliveryCharge !== null &&
        order.deliveryCharge !== undefined &&
        order.weightSurcharge !== null &&
        order.weightSurcharge !== undefined &&
        order.appFee !== null &&
        order.appFee !== undefined;

      return (
        <View style={styles.historyBox}>
          <Text style={styles.editLabel}>
            {language === 'en' ? 'Bill Breakdown' : 'बिल का पूरा हिसाब'}
          </Text>

          {items.map((item, index) => (
            <Text key={`${order.id}-bill-${index}`}>
              {item.name}: {money(item.price)} × {item.qty} {item.unit || ''}
              {' = '}
              {money(Number(item.price || 0) * Number(item.qty || 0))}
            </Text>
          ))}

          <Text>
            {language === 'en' ? 'Items Subtotal' : 'सामान का कुल'}:
            {' '}{money(savedItemSubtotal)}
          </Text>

          {hasSavedCharges ? (
            <>
              <Text>
                {language === 'en' ? 'Delivery Charge' : 'डिलीवरी चार्ज'}:
                {' '}{money(order.deliveryCharge)}
              </Text>
              <Text>
                {language === 'en' ? 'Weight Extra Charge' : 'वजन का अतिरिक्त चार्ज'}:
                {' '}{money(order.weightSurcharge)}
              </Text>
              <Text>
                {language === 'en' ? 'App Fee' : 'ऐप फीस'}:
                {' '}{money(order.appFee)}
              </Text>

              {order.totalWeightKg !== null &&
                order.totalWeightKg !== undefined && (
                  <Text>
                    {language === 'en' ? 'Total Weight' : 'कुल वजन'}:
                    {' '}{order.totalWeightKg} kg
                  </Text>
                )}
            </>
          ) : (
            <Text style={styles.muted}>
              {language === 'en'
                ? 'Extra charges were not saved separately for this older order.'
                : 'इस पुराने ऑर्डर के अलग-अलग अतिरिक्त चार्ज रिकॉर्ड में सेव नहीं हैं।'}
            </Text>
          )}

          <Text style={styles.item}>
            {language === 'en' ? 'Final Total' : 'अंतिम कुल'}:
            {' '}{money(order.total)}
          </Text>
        </View>
      );
    }


    useEffect(() => {
      if (screen !== 'myorders') return undefined;
      let active = true;
      let refreshing = false;
      const refreshAllCustomerOrders = async () => {
        if (refreshing) return;
        refreshing = true;
        try {
          const currentOrders = data.orders.filter(order => order.customerOrderToken);
          const updates = await Promise.all(currentOrders.map(async order => {
            try {
              const result = await apiRequest(
                `/api/orders/${encodeURIComponent(order.id)}/status`,
                {},
                order.customerOrderToken,
              );
              return result.success && result.order
                ? {
                    id: order.id,
                    update: normalizeOrder({
                      ...result.order,
                      customer_order_token: result.order.customer_order_token || order.customerOrderToken,
                      history: result.history || [],
                    }),
                  }
                : null;
            } catch (error) {
              console.log('Live order status refresh error:', error.message);
              return null;
            }
          }));
          if (active) {
            const validUpdates = updates.filter(Boolean);
            if (validUpdates.length) {
              setData(previous => ({
                ...previous,
                orders: previous.orders.map(order => {
                  const found = validUpdates.find(item => item.id === order.id);
                  return found ? { ...order, ...found.update } : order;
                }),
              }));
            }
          }
        } finally {
          refreshing = false;
        }
      };
      refreshAllCustomerOrders();
      const interval = setInterval(refreshAllCustomerOrders, 15000);
      const appStateSubscription = AppState.addEventListener('change', nextState => {
        if (nextState === 'active') refreshAllCustomerOrders();
      });
      return () => {
        active = false;
        clearInterval(interval);
        appStateSubscription?.remove();
      };
    }, [screen]);

    async function refreshCustomerOrder(order) {
      if (!order.customerOrderToken) {
        Alert.alert(
          t('refreshStatus'),
          language === 'en'
            ? 'This older order has no refresh token saved on this phone.'
            : 'इस पुराने ऑर्डर का स्टेटस टोकन इस फोन में सेव नहीं है।',
        );
        return;
      }

      try {
        const result = await apiRequest(
          `/api/orders/${encodeURIComponent(order.id)}/status`,
          {},
          order.customerOrderToken,
        );

        if (result.success && result.order) {
          const updated = normalizeOrder({
            ...result.order,
            customer_order_token:
              result.order.customer_order_token ||
              order.customerOrderToken,
            history: result.history || [],
          });

          setData(previous => ({
            ...previous,
            orders: previous.orders.map(item =>
              item.id === order.id ? {...item, ...updated} : item,
            ),
          }));
        }
      } catch (error) {
        Alert.alert(t('ordersNotLoaded'), error.message);
      }
    }

    function cancelCustomerOrder(order) {
      if (
        ['Delivered', 'Cancelled'].includes(order.status) ||
        !order.customerOrderToken
      ) {
        Alert.alert(t('cannotCancel'));
        return;
      }

      setCancellationOrder(order);
      setCancellationReason('');
    }

    async function submitCancellation() {
      const reason = cancellationReason.trim();

      if (!reason) {
        Alert.alert(t('reasonRequired'));
        return;
      }

      if (!cancellationOrder?.customerOrderToken) {
        Alert.alert(t('cannotCancel'));
        return;
      }

      setLoading(true);

      try {
        const result = await apiRequest(
          `/api/orders/${encodeURIComponent(cancellationOrder.id)}/cancel`,
          {
            method: 'PATCH',
            body: JSON.stringify({reason}),
          },
          cancellationOrder.customerOrderToken,
        );

        if (result.success) {
          const updatedOrder = normalizeOrder({
            ...(result.order || cancellationOrder),
            status: result.order?.status || 'Cancelled',
            cancellation_reason:
              result.order?.cancellation_reason ||
              result.order?.cancellationReason ||
              reason,
          });

          setData(previous => ({
            ...previous,
            orders: previous.orders.map(item =>
              item.id === cancellationOrder.id
                ? {...item, ...updatedOrder}
                : item,
            ),
          }));

          setCancellationOrder(null);
          setCancellationReason('');

          Alert.alert(t('success'), t('orderCancelled'));
        } else {
          Alert.alert(t('cannotCancel'));
        }
      } catch (error) {
        Alert.alert(t('updateFailed'), error.message);
      } finally {
        setLoading(false);
      }
    }

    async function adminLogin() {
      if (!adminId.trim() || !adminPassword.trim()) {
        Alert.alert(t('infoIncomplete'), t('adminInfo'));
        return;
      }

      setLoading(true);

      try {
        const result = await apiRequest('/api/admin/login', {
          method: 'POST',
          body: JSON.stringify({
            admin_id: adminId.trim(),
            password: adminPassword,
          }),
        });

        if (!result.success || !result.token) {
          throw new Error(t('adminFailed'));
        }

        setAdminToken(result.token);
        setAdminPassword('');

        await loadAdminOrders(result.token);
        await loadAdminOffers(result.token);

        setScreen('admin');
        Alert.alert(t('success'), t('adminLoginSuccess'));
      } catch (error) {
        Alert.alert(t('adminError'), error.message);
      } finally {
        setLoading(false);
      }
    }

    async function loadAdminOrders(token = adminToken) {
      if (!token) return;

      try {
        const result = await apiRequest('/api/admin/orders', {}, token);

        if (result.success && Array.isArray(result.orders)) {
          setData(previous => {
            const localById = new Map(
              previous.orders.map(order => [
                String(order.id),
                order,
              ]),
            );

            const remoteOrders = result.orders.map(rawOrder => {
              const remote = normalizeOrder(rawOrder);
              const local = localById.get(String(remote.id));

              return {
                ...local,
                ...remote,
                customerOrderToken:
                  remote.customerOrderToken ||
                  local?.customerOrderToken ||
                  '',
              };
            });

            const remoteIds = new Set(
              remoteOrders.map(order => String(order.id)),
            );

            const localOnlyOrders = previous.orders.filter(
              order => !remoteIds.has(String(order.id)),
            );

            return {
              ...previous,
              orders: [...remoteOrders, ...localOnlyOrders],
            };
          });
        }
      } catch (error) {
        Alert.alert(t('ordersNotLoaded'), error.message);
      }
    }

    async function loadBusinessSummary(token = adminToken) {
      if (!token) return;
      setBusinessLoading(true);
      try {
        const result = await apiRequest('/api/admin/business/summary', {}, token);
        if (!result.success) throw new Error(result.message || 'हिसाब लोड नहीं हुआ।');
        setBusinessData({
          shops: Array.isArray(result.shops) ? result.shops : [],
          entries: Array.isArray(result.entries) ? result.entries : [],
          settlements: Array.isArray(result.settlements) ? result.settlements : [],
          orderLinks: Array.isArray(result.orderLinks) ? result.orderLinks : [],
          totals: result.totals || {}, shopTotals: result.shopTotals || {},
          activeCount: Number(result.activeCount || 0), inactiveCount: Number(result.inactiveCount || 0),
        });
      } catch (error) {
        Alert.alert(language === 'en' ? 'Business accounting' : 'दुकान और हिसाब', error.message);
      } finally { setBusinessLoading(false); }
    }
    async function openShopManagement() { setScreen('shopManagement'); await loadBusinessSummary(); }
    async function openAccounting() { setScreen('accounting'); await Promise.all([loadBusinessSummary(), loadAdminOrders()]); }
    async function addBusinessShop() {
      if (!newBusinessShopName.trim()) { Alert.alert(language === 'en' ? 'Shop name required' : 'दुकान का नाम जरूरी है'); return; }
      setBusinessLoading(true);
      try {
        await apiRequest('/api/admin/business/shops', {method:'POST', body:JSON.stringify({name:newBusinessShopName.trim(),address:newBusinessShopAddress.trim()})}, adminToken);
        setNewBusinessShopName(''); setNewBusinessShopAddress('');
        await loadBusinessSummary();
        Alert.alert(language === 'en' ? 'Success' : 'सफल', language === 'en' ? 'Shop added.' : 'नई दुकान जुड़ गई।');
      } catch(error) { Alert.alert(language === 'en' ? 'Could not add shop' : 'दुकान नहीं जुड़ी', error.message); }
      finally { setBusinessLoading(false); }
    }
    async function toggleBusinessShop(shop) {
      setBusinessLoading(true);
      try {
        await apiRequest(`/api/admin/business/shops/${encodeURIComponent(shop.id)}`, {method:'PATCH',body:JSON.stringify({name:shop.name,address:shop.address||'',is_active:!shop.is_active})}, adminToken);
        await loadBusinessSummary();
      } catch(error) { Alert.alert(language === 'en' ? 'Shop update failed' : 'दुकान अपडेट नहीं हुई', error.message); }
      finally { setBusinessLoading(false); }
    }
    async function recordBusinessPayment(shop) {
      const amount=Number(businessPaymentDrafts[shop.id]||0);
      if(!Number.isFinite(amount)||amount<=0){Alert.alert(language==='en'?'Enter valid amount':'सही भुगतान राशि भरें।');return;}
      setBusinessLoading(true);
      try {
        await apiRequest('/api/admin/business/settlements',{method:'POST',body:JSON.stringify({shop_id:shop.id,amount,note:'Shop commission payment received'})},adminToken);
        setBusinessPaymentDrafts(prev=>({...prev,[shop.id]:''}));
        await loadBusinessSummary();
        Alert.alert(language==='en'?'Payment saved':'भुगतान सेव हो गया।');
      } catch(error) { Alert.alert(language==='en'?'Payment not saved':'भुगतान सेव नहीं हुआ',error.message); }
      finally { setBusinessLoading(false); }
    }
    async function assignOrderToBusinessShop(orderId, shopId) {
      setBusinessLoading(true);
      try {
        await apiRequest(`/api/admin/business/orders/${encodeURIComponent(orderId)}/shop`,{method:'PATCH',body:JSON.stringify({shop_id:shopId})},adminToken);
        await loadBusinessSummary();
        Alert.alert(language==='en'?'Shop assigned':'ऑर्डर दुकान से जोड़ दिया गया।');
      } catch(error) { Alert.alert(language==='en'?'Assignment failed':'दुकान नहीं जुड़ी',error.message); }
      finally { setBusinessLoading(false); }
    }

    async function updateOrderStatus(orderId, status) {
      if (loading) return;

      setLoading(true);

      try {
        const result = await apiRequest(
          `/api/admin/orders/${encodeURIComponent(orderId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({status}),
          },
          adminToken,
        );

        if (result.success) {
          setData(previous => ({
            ...previous,
            orders: previous.orders.map(order =>
              String(order.id) === String(orderId)
                ? {...order, status: result.order?.status || status}
                : order,
            ),
          }));

          if (status === 'Delivered' && result.business_ledger_saved === false) {
            Alert.alert(
              language === 'en' ? 'Order delivered; accounts not saved' : 'ऑर्डर डिलीवर हुआ, हिसाब सेव नहीं हुआ',
              language === 'en' ? 'Check that the Supabase business migration has been applied and an active shop exists.' : 'Supabase की दुकान/हिसाब वाली SQL migration लागू करें और कम से कम एक दुकान चालू रखें।',
            );
          } else {
            Alert.alert(t('success'), t('orderUpdated'));
          }
        }
      } catch (error) {
        Alert.alert(t('updateFailed'), error.message);
      } finally {
        setLoading(false);
      }
    }

    async function chooseProductImage() {
      try {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            t('productImage'),
            language === 'en'
              ? 'Allow photo-library access to choose a product image.'
              : 'सामान की फोटो चुनने के लिए गैलरी की अनुमति दें।',
          );
          return null;
        }

        const picked = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });

        if (picked.canceled || !picked.assets?.length) return null;

        return picked.assets[0];
      } catch (error) {
        Alert.alert(
          t('productImage'),
          error.message || t('uploadFailed'),
        );
        return null;
      }
    }

    async function selectNewProductImage() {
      const photo = await chooseProductImage();
      if (photo) setNewImage(photo);
    }

    async function uploadProductImage(photo) {
      if (!photo?.uri) throw new Error(t('uploadFailed'));

      const form = new FormData();

      form.append('file', {
        uri: photo.uri,
        name: photo.fileName || `product-${Date.now()}.jpg`,
        type: photo.mimeType || 'image/jpeg',
      });

      const response = await fetch(
        `${API_BASE_URL}/api/admin/products/upload-image`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          body: form,
        },
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(result.message || result.error || t('uploadFailed'));
      }

      const imageUrl = result.image_url || result.url;
      if (!imageUrl) throw new Error(t('uploadFailed'));

      return imageUrl;
    }

    async function addProduct() {
      if (!newName.trim() || !newPrice.trim() || !newStock.trim()) {
        Alert.alert(t('infoIncomplete'), t('productInfo'));
        return;
      }

      const price = Number(newPrice);
      const stock = Number(newStock);

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        Alert.alert(t('wrongInfo'), t('priceStockError'));
        return;
      }

      setLoading(true);  try {
    const imageUrl = newImage
      ? await uploadProductImage(newImage)
      : null;

    const result = await apiRequest(
      '/api/admin/products',
      {
        method: 'POST',
        body: JSON.stringify({
          name: newName.trim(),
          price,
          stock,
          image_url: imageUrl,
        }),
      },
      adminToken,
    );

    if (!result.success || !result.product) {
      throw new Error(t('productNotAdded'));
    }

    setData(previous => ({
      ...previous,
      products: [
        ...previous.products,
        normalizeProduct(result.product),
      ],
    }));

    setNewName('');
    setNewPrice('');
    setNewStock('');
    setNewImage(null);

    Alert.alert(t('success'), t('productAdded'));
  } catch (error) {
    Alert.alert(t('productAddFailed'), error.message);   } finally {
    setLoading(false);
  }
}

async function replaceProductImage(product) {
  if (loading || uploadingPhotoId) return;

  const photo = await chooseProductImage();
  if (!photo) return;

  setUploadingPhotoId(product.id);

  try {
    const imageUrl = await uploadProductImage(photo);

    const result = await apiRequest(
      `/api/admin/products/${encodeURIComponent(product.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({image_url: imageUrl}),
      },
      adminToken,
    );

    if (!result.success) {
      throw new Error(result.message || t('uploadFailed'));
    }

    setData(previous => ({
      ...previous,
      products: previous.products.map(item =>
        item.id === product.id
          ? {...item, image_url: imageUrl}
          : item,
      ),
    }));

    Alert.alert(t('success'), t('photoUploaded'));
  } catch (error) {
    Alert.alert(t('uploadFailed'), error.message);
  } finally {
    setUploadingPhotoId('');
  }
}

async function saveProductPriceStock(product) {
  if (loading) return;

  const draft = editingProducts[product.id] || {};
  const priceText = String(draft.price ?? product.price).trim();
  const stockText = String(draft.stock ?? product.stock).trim();
  const price = Number(priceText);
  const stock = Number(stockText);

  if (!priceText || !Number.isFinite(price) || price <= 0) {
    Alert.alert(t('wrongInfo'), t('changesFailed'));
    return;
  }

  if (!stockText || !Number.isInteger(stock) || stock < 0) {
    Alert.alert(t('wrongInfo'), t('changesFailed'));
    return;
  }

  setLoading(true);

  try {
    const result = await apiRequest(
      `/api/admin/products/${encodeURIComponent(product.id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({price, stock}),
      },
      adminToken,
    );

    if (!result.success) {
      throw new Error(result.message || t('changesFailed'));
    }

    setData(previous => ({
      ...previous,
      products: previous.products.map(item =>
        item.id === product.id
          ? {...item, price, stock}
          : item,
      ),
    }));

    setEditingProducts(previous => {
      const next = {...previous};
      delete next[product.id];
      return next;
    });

    Alert.alert(t('success'), t('changesSaved'));
  } catch (error) {
    Alert.alert(
      t('changesFailed'),
      error.message || t('changesFailed'),
    );
  } finally {
    setLoading(false);
  }
}

async function logoutCustomer() {
  try {
    await AsyncStorage.removeItem(PROFILE_KEY);
    setProfileName('');
    setProfilePhone('');
    setProfileAddress('');
    setProfilePinCode('');
    setSavedAddresses([]);
    setSelectedAddressId('');
    setDeliveryAddress('');
    setDeliveryPinCode('');
    setUseAlternateAddress(false);
    setName('');
    setPhone('');
    setAddress('');
    setPinCode('');
    setScreen('home');
    Alert.alert(
      language === 'en' ? 'Logged out' : 'लॉगआउट हो गया',
      language === 'en'
        ? 'Your profile has been signed out on this phone. Orders and cart are kept safe.'
        : 'इस फोन से आपकी प्रोफाइल लॉगआउट हो गई है। आपके ऑर्डर और कार्ट सुरक्षित रखे गए हैं।',
    );
  } catch (error) {
    Alert.alert(language === 'en' ? 'Logout failed' : 'लॉगआउट नहीं हुआ', error.message);
  }
}

function logoutAdmin() {
  setAdminToken('');
  setAdminId('');
  setAdminPassword('');
  setScreen('home');

  Alert.alert(t('success'), t('logoutSuccess'));
}

function openSupportEmail() {
  Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() =>
    Alert.alert(t('emailSupport'), t('emailOpenError')),
  );
}

function openWhatsApp() {
  Linking.openURL(
    `https://wa.me/${SUPPORT_PHONE.replace('+', '')}`,
  ).catch(() =>
    Alert.alert('Error', 'WhatsApp could not be opened'),
  );
}

function callSupport() {
  Linking.openURL(`tel:${SUPPORT_PHONE}`).catch(() =>
    Alert.alert('Error', 'Calling could not be started'),
  );
}

if (showSplash) {
  return (
    <View style={styles.splash}>
      <View style={styles.splashLogo}>
        <Text style={styles.splashHindi}>बिलेजो</Text>
      </View>
      <Text style={styles.splashEnglish}>BILJEO</Text>
    </View>
  );
}

return (
  <SafeAreaView style={[styles.safe, screen === 'home' && styles.homeSafe]}>
    {header}

    {screen !== 'login' && (
      screen === 'home' ? (
        <View style={styles.homeNav}>
          <TouchableOpacity
            style={styles.homeNavButton}
            onPress={() => setScreen('home')}>
            <Text style={styles.homeNavText}>
              {language === 'en' ? 'Home' : 'होम'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.homeNavButton}
            onPress={() => setScreen('myorders')}>
            <Text style={styles.homeNavText}>
              {language === 'en' ? 'My Orders' : 'मेरे ऑर्डर'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.nav}>
          {button(t('home'), () => setScreen('home'))}
          {button(t('myOrders'), () => setScreen('myorders'))}
        </View>
      )
    )}

    {cancellationOrder ? (
      <View style={styles.cancelOverlay}>
        <View style={styles.cancelDialog}>
          <Text style={styles.title}>{t('cancelReasonTitle')}</Text>
          <TextInput
            value={cancellationReason}
            onChangeText={setCancellationReason}
            placeholder={t('cancelReasonPlaceholder')}
            multiline
            textAlignVertical="top"
            style={styles.cancelReasonInput}
            placeholderTextColor="#8193a5"
          />
          {button(t('submitCancellation'), submitCancellation, true, loading)}
          {button(
            language === 'en' ? 'Back' : 'वापस',
            () => {
              setCancellationOrder(null);
              setCancellationReason('');
            },
            false,
            loading,
          )}
        </View>
      </View>
    ) : null}

    {screen === 'home' && (
      <ScrollView style={styles.body}>
        <View style={styles.homeStatusRow}>
          <View style={styles.homeStatusBar} />
          <Text style={styles.homeStatusText}>
            {isOnline
              ? (language === 'en' ? 'Online' : 'ऑनलाइन')
              : (language === 'en' ? 'Offline' : 'ऑफलाइन')}
          </Text>
        </View>

        <Text style={styles.homeOrderTitle}>
          {language === 'en' ? 'Order Groceries' : 'राशन ऑर्डर करें'}
        </Text>

        {apiError ? (
          <Text style={styles.errorText}>{apiError}</Text>
        ) : null}

        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <View style={{flex:1}}>{field(search, setSearch, t('search'))}</View>
        </View>

        <Text style={styles.serviceAreaText}>
          {language === 'en'
            ? 'Service area: 15 kilometers'
            : 'सेवा क्षेत्र: 15 किलोमीटर'}
        </Text>

        {offers
          .filter(offer => offer.is_active === true)
          .map(offer => (
            <View style={styles.card} key={`customer-offer-${offer.id}`}>
              <Text style={styles.title}>{offer.title}</Text>

              {offer.image_url ? (
                <Image
                  source={{uri: offer.image_url}}
                  style={styles.offerImage}
                  resizeMode="cover"
                />
              ) : null}

              {offer.description ? (
                <Text style={styles.muted}>{offer.description}</Text>
              ) : null}
            </View>
          ))}

        <View style={styles.productGrid}>
          {items.map(product => (
            <View key={product.id} style={styles.productGridCard}>
              {product.image_url ? (
                <Image
                  source={{uri: product.image_url}}
                  style={styles.productGridImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.productGridImagePlaceholder}>
                  <Text style={styles.item}>📦</Text>
                </View>
              )}

              <Text style={styles.productGridName}>
                {productLabel(product)}
              </Text>

              <Text style={styles.productGridPrice}>
                {money(product.price)} / {unitLabel(product.unit)}
              </Text>

              <Text style={styles.productGridStock}>
                {t('available')}: {product.stock}
              </Text>

              <View style={styles.productGridQty}>
                {button('−', () => changeQuantity(product.id, -1))}
                <Text style={styles.item}>
                  {cart[product.id] || 0}
                </Text>
                {button('+', () => changeQuantity(product.id, 1))}
              </View>
            </View>
          ))}
        </View>

        {items.length === 0 && (
          <Text style={styles.muted}>{t('noProduct')}</Text>
        )}

        <View style={styles.total}>
          <Text style={styles.item}>
            {t('total')}: {money(total)}
          </Text>
          <Text style={styles.muted}>{t('paymentCod')}</Text>
        </View>

        {button(
          language === 'en'
            ? `View Cart (${cartCount})`
            : `कार्ट देखें (${cartCount})`,
          () => setScreen('cart'),
          true,
        )}
      </ScrollView>
    )}

    {screen === 'cart' && (
      <ScrollView style={styles.body}>
        <Text style={styles.title}>
          {language === 'en' ? 'My Cart' : 'मेरा कार्ट'}
        </Text>

        {Object.entries(cart)
          .filter(([id, quantity]) =>
            quantity > 0 &&
            data.products.some(product => product.id === id),
          )
          .map(([id, quantity]) => {
            const product = data.products.find(item => item.id === id);
            const lineTotal = Number(product.price || 0) * quantity;

            return (
              <View style={styles.cartItemCard} key={`cart-${id}`}>
                <View style={styles.cartItemDetails}>
                  {product.image_url ? (
                    <Image
                      source={{uri: product.image_url}}
                      style={styles.cartItemImage}
                      resizeMode="cover"
                    />
                  ) : null}

                  <View style={styles.cartItemText}>
                    <Text style={styles.item}>
                      {productLabel(product)}
                    </Text>
                    <Text style={styles.muted}>
                      {money(product.price)} / {unitLabel(product.unit)}
                    </Text>
                    <Text style={styles.cartLineTotal}>
                      {language === 'en' ? 'Amount' : 'रकम'}: {money(lineTotal)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cartControls}>
                  <TouchableOpacity
                    style={styles.cartQtyButton}
                    onPress={() => changeQuantity(id, -1)}>
                    <Text style={styles.cartQtyButtonText}>−</Text>
                  </TouchableOpacity>

                  <Text style={styles.cartQtyNumber}>{quantity}</Text>

                  <TouchableOpacity
                    style={styles.cartQtyButton}
                    onPress={() => changeQuantity(id, 1)}>
                    <Text style={styles.cartQtyButtonText}>+</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.removeCartButton}
                    onPress={() => removeCartItem(id)}>
                    <Text style={styles.removeCartText}>
                      {language === 'en' ? 'Remove' : 'हटाएँ'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

        {cartCount === 0 && (
          <View style={styles.card}>
            <Text style={styles.item}>
              {language === 'en' ? 'Your cart is empty.' : 'आपका कार्ट खाली है।'}
            </Text>
          </View>
        )}

        <View style={styles.total}>
          <Text style={styles.item}>
            {language === 'en' ? 'Cart Total' : 'कार्ट का कुल'}: {money(total)}
          </Text>
          <Text style={styles.muted}>{t('paymentCod')}</Text>
        </View>

        {cartCount > 0 && (
          <>
            <Text style={styles.title}>
              {language === 'en' ? 'Delivery Details' : 'डिलीवरी की जानकारी'}
            </Text>

            <Text style={styles.muted}>
              {language === 'en'
                ? 'Your saved Profile details will be used for this order.'
                : 'इस ऑर्डर के लिए आपकी प्रोफाइल में सेव जानकारी इस्तेमाल होगी।'}
            </Text>

            <View style={styles.card}>
              <Text style={styles.item}>{profileName || '-'}</Text>
              <Text>{profilePhone || '-'}</Text>
              <Text>{savedAddresses.find(item => item.id === selectedAddressId)?.address || profileAddress || '-'}</Text>
              <Text>
                {language === 'en' ? 'PIN Code' : 'पिन कोड'}: {savedAddresses.find(item => item.id === selectedAddressId)?.pinCode || profilePinCode || '-'}
              </Text>
            </View>

            {button(
              language === 'en' ? 'Edit Profile' : 'प्रोफाइल बदलें',
              () => setScreen('profile'),
            )}

            {button(
              language === 'en' ? 'Place COD Order' : 'कैश ऑन डिलीवरी ऑर्डर करें',
              placeOrder,
              true,
              loading,
            )}
          </>
        )}

        {button(
          language === 'en' ? 'Continue Shopping' : 'खरीदारी जारी रखें',
          () => setScreen('home'),
        )}
      </ScrollView>
    )}

    {screen === 'profile' && (
      <ScrollView style={styles.body}>
        <Text style={styles.title}>{language === 'en' ? 'Customer Profile' : 'ग्राहक प्रोफाइल'}</Text>

        <Text style={styles.title}>{language === 'en' ? 'Account and Personal Information' : 'खाता और व्यक्तिगत जानकारी'}</Text>
        <TouchableOpacity style={styles.row} onPress={openPrimaryAddressEditor}><Text style={styles.item}>{language === 'en' ? 'My Personal Information' : 'मेरी व्यक्तिगत जानकारी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('currentAddress')}><Text style={styles.item}>{language === 'en' ? 'My Current Address' : 'मेरा वर्तमान पता'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('addresses')}><Text style={styles.item}>{language === 'en' ? 'My Other Addresses' : 'मेरे दूसरे पते'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => { setOrdersReturnScreen('profile'); setScreen('myorders'); }}><Text style={styles.item}>{language === 'en' ? 'My Orders' : 'मेरे ऑर्डर'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('paymentInfo')}><Text style={styles.item}>{language === 'en' ? 'Payment Information' : 'भुगतान की जानकारी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

        <Text style={styles.title}>{language === 'en' ? 'Customer Support' : 'ग्राहक सहायता'}</Text>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('customerCare')}><Text style={styles.item}>{language === 'en' ? 'Customer Care' : 'कस्टमर केयर'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('contactSupport')}><Text style={styles.item}>{language === 'en' ? 'Contact Support' : 'सहायता से संपर्क करें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('complaints')}><Text style={styles.item}>{language === 'en' ? 'Register a Complaint' : 'शिकायत दर्ज करें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('faq')}><Text style={styles.item}>{language === 'en' ? 'Help / FAQ' : 'मदद / सामान्य सवाल'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

        <Text style={styles.title}>{language === 'en' ? 'App Settings' : 'ऐप सेटिंग'}</Text>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('languageSettings')}><Text style={styles.item}>{language === 'en' ? 'Choose Language' : 'भाषा चुनें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('notificationsSettings')}><Text style={styles.item}>{language === 'en' ? 'Notification Settings' : 'नोटिफिकेशन सेटिंग'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('locationSettings')}><Text style={styles.item}>{language === 'en' ? 'Location and GPS Settings' : 'लोकेशन और GPS सेटिंग'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

        <Text style={styles.title}>{language === 'en' ? 'Legal Information' : 'कानूनी जानकारी'}</Text>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('privacy')}><Text style={styles.item}>{language === 'en' ? 'Privacy Policy' : 'प्राइवेसी पॉलिसी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('terms')}><Text style={styles.item}>{language === 'en' ? 'Terms and Conditions' : 'नियम और शर्तें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('refundPolicy')}><Text style={styles.item}>{language === 'en' ? 'Refund and Cancellation Policy' : 'रिफंड और कैंसिलेशन पॉलिसी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
        <TouchableOpacity style={styles.row} onPress={() => setScreen('about')}><Text style={styles.item}>{language === 'en' ? 'About BILJEO' : 'BILJEO के बारे में'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

        <Text style={styles.title}>{language === 'en' ? 'Account' : 'खाता'}</Text>
        <TouchableOpacity style={styles.row} onPress={() => Alert.alert(language === 'en' ? 'Logout' : 'लॉगआउट', language === 'en' ? 'Do you want to log out?' : 'क्या आप लॉगआउट करना चाहते हैं?', [{text: language === 'en' ? 'Cancel' : 'रद्द करें', style:'cancel'}, {text: language === 'en' ? 'Logout' : 'लॉगआउट', style:'destructive', onPress: logoutCustomer}])}><Text style={{color:'#b42318',fontWeight:'bold'}}>{language === 'en' ? 'Logout' : 'लॉगआउट'}</Text><Text style={{color:'#b42318',fontWeight:'bold'}}>›</Text></TouchableOpacity>
      </ScrollView>
    )}

    {['settings', 'currentAddress', 'customerDetails', 'addresses', 'addAddress', 'support', 'about', 'languageSettings', 'locationSettings', 'notificationsSettings', 'privacy', 'terms', 'paymentInfo', 'customerCare', 'contactSupport', 'complaints', 'faq', 'privacySecurity', 'refundPolicy'].includes(screen) && (
      <ScrollView style={styles.body}>
        <Text style={styles.title}>{
          ({
            settings: language === 'en' ? 'Settings' : 'सेटिंग्स',
            currentAddress: language === 'en' ? 'My Current Address' : 'मेरा वर्तमान पता',
            customerDetails: language === 'en' ? 'My Profile' : 'मेरी प्रोफाइल',
            addresses: language === 'en' ? 'My Saved Addresses' : 'मेरे सेव किए गए पते',
            addAddress: language === 'en' ? 'Add New Address' : 'नया पता जोड़ें',
            support: language === 'en' ? 'Support' : 'सहायता',
            about: language === 'en' ? 'About BILJEO' : 'BILJEO के बारे में',
            languageSettings: language === 'en' ? 'Language' : 'भाषा',
            locationSettings: language === 'en' ? 'Location and GPS' : 'लोकेशन और GPS',
            notificationsSettings: language === 'en' ? 'Notifications' : 'नोटिफिकेशन',
            privacy: language === 'en' ? 'Privacy Policy' : 'प्राइवेसी पॉलिसी',
            terms: language === 'en' ? 'Terms and Conditions' : 'नियम और शर्तें',
            paymentInfo: language === 'en' ? 'Payment Information' : 'भुगतान की जानकारी',
            customerCare: language === 'en' ? 'Customer Care' : 'कस्टमर केयर',
            contactSupport: language === 'en' ? 'Contact Support' : 'सहायता से संपर्क करें',
            complaints: language === 'en' ? 'Complaints' : 'शिकायत',
            faq: language === 'en' ? 'Help / FAQ' : 'मदद / सामान्य सवाल',
            privacySecurity: language === 'en' ? 'Privacy and Security' : 'प्राइवेसी और सुरक्षा',
            refundPolicy: language === 'en' ? 'Refund and Cancellation Policy' : 'रिफंड और कैंसिलेशन पॉलिसी'
          })[screen]
        }</Text>

        {screen === 'settings' && (
          <>
            <Text style={styles.title}>{language === 'en' ? 'Customer Account' : 'ग्राहक खाता'}</Text>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('customerDetails')}><Text style={styles.item}>{language === 'en' ? 'My Profile' : 'मेरी प्रोफाइल'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('addresses')}><Text style={styles.item}>{language === 'en' ? 'My Saved Addresses' : 'मेरे सेव किए गए पते'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => { setOrdersReturnScreen('settings'); setScreen('myorders'); }}><Text style={styles.item}>{language === 'en' ? 'My Orders' : 'मेरे ऑर्डर'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('paymentInfo')}><Text style={styles.item}>{language === 'en' ? 'Payment Information' : 'भुगतान की जानकारी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

            <Text style={styles.title}>{language === 'en' ? 'Customer Support' : 'ग्राहक सहायता'}</Text>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('customerCare')}><Text style={styles.item}>{language === 'en' ? 'Customer Care' : 'कस्टमर केयर'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('contactSupport')}><Text style={styles.item}>{language === 'en' ? 'Contact Support' : 'सहायता से संपर्क करें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('complaints')}><Text style={styles.item}>{language === 'en' ? 'Register a Complaint' : 'शिकायत दर्ज करें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('faq')}><Text style={styles.item}>{language === 'en' ? 'Help / FAQ' : 'मदद / सामान्य सवाल'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

            <Text style={styles.title}>{language === 'en' ? 'App Settings' : 'ऐप सेटिंग्स'}</Text>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('languageSettings')}><Text style={styles.item}>{language === 'en' ? 'Choose Language' : 'भाषा चुनें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('notificationsSettings')}><Text style={styles.item}>{language === 'en' ? 'Notifications' : 'नोटिफिकेशन'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

            <Text style={styles.title}>{language === 'en' ? 'Legal & Information' : 'कानूनी जानकारी और विवरण'}</Text>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('privacy')}><Text style={styles.item}>{language === 'en' ? 'Privacy Policy' : 'प्राइवेसी पॉलिसी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('terms')}><Text style={styles.item}>{language === 'en' ? 'Terms and Conditions' : 'नियम और शर्तें'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('refundPolicy')}><Text style={styles.item}>{language === 'en' ? 'Refund & Cancellation Policy' : 'रिफंड और कैंसिलेशन पॉलिसी'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>
            <TouchableOpacity style={styles.row} onPress={() => setScreen('about')}><Text style={styles.item}>{language === 'en' ? 'About BILJEO' : 'BILJEO के बारे में'}</Text><Text style={styles.item}>›</Text></TouchableOpacity>

            <Text style={styles.title}>{language === 'en' ? 'Account' : 'खाता'}</Text>
            <TouchableOpacity style={styles.row} onPress={() => Alert.alert(language === 'en' ? 'Logout' : 'लॉगआउट', language === 'en' ? 'Do you want to log out?' : 'क्या आप लॉगआउट करना चाहते हैं?', [{text: language === 'en' ? 'Cancel' : 'रद्द करें', style:'cancel'}, {text: language === 'en' ? 'Logout' : 'लॉगआउट', style:'destructive', onPress: logoutCustomer}])}><Text style={{color:'#b42318',fontWeight:'bold'}}>{language === 'en' ? 'Logout' : 'लॉगआउट'}</Text><Text style={{color:'#b42318',fontWeight:'bold'}}>›</Text></TouchableOpacity>
          </>
        )}

        {screen === 'currentAddress' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Protected current delivery address' : 'सुरक्षित वर्तमान डिलीवरी पता'}</Text>
            <Text>{profileAddress || (language === 'en' ? 'No home address saved.' : 'घर का पता सेव नहीं है।')}</Text>
            <Text style={styles.muted}>PIN: {profilePinCode || '-'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'This current address cannot be deleted from the address list.' : 'इस वर्तमान पते को दूसरे पतों की सूची से डिलीट नहीं किया जा सकता।'}</Text>
            {button(language === 'en' ? 'Edit Current Address' : 'वर्तमान पता एडिट करें', openPrimaryAddressEditor, true)}
            {button(language === 'en' ? 'Manage Other Addresses' : 'दूसरे पते मैनेज करें', () => setScreen('addresses'))}
          </View>
        )}

        {screen === 'customerDetails' && (
          <>
            <Text style={styles.title}>
              {language === 'en' ? 'Personal Details' : 'व्यक्तिगत जानकारी'}
            </Text>
            <Text style={styles.muted}>
              {language === 'en'
                ? 'Update your name and primary home delivery address.'
                : 'अपना नाम और पहला/घर का डिलीवरी पता अपडेट करें।'}
            </Text>

            <Text style={styles.editLabel}>{t('customerName')}</Text>
            <TextInput
              value={profileName}
              onChangeText={setProfileName}
              placeholder={t('customerName')}
              style={styles.input}
            />

            <Text style={styles.editLabel}>{language === 'en' ? 'Address Name / Label' : 'पते का नाम / लेबल'}</Text>
            <TextInput
              value={addressDraft.label}
              onChangeText={value => updatePrimaryAddressDraft('label', value)}
              placeholder={language === 'en' ? 'Home' : 'घर'}
              style={styles.input}
            />

            <Text style={styles.editLabel}>{t('mobile')}</Text>
            <TextInput
              value={addressDraft.mobile}
              onChangeText={value => {
                const mobile = value.replace(/\D/g, '').slice(0, 10);
                setProfilePhone(mobile);
                updatePrimaryAddressDraft('mobile', mobile);
              }}
              placeholder={t('mobile')}
              keyboardType="phone-pad"
              maxLength={10}
              style={styles.input}
            />

            <Text style={styles.editLabel}>{language === 'en' ? 'House / Flat Number' : 'मकान / फ्लैट नंबर'}</Text>
            <TextInput value={addressDraft.houseFlat} onChangeText={value => updatePrimaryAddressDraft('houseFlat', value)} placeholder={language === 'en' ? 'House / Flat number' : 'मकान / फ्लैट नंबर'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'Street / Locality' : 'गली / मोहल्ला'}</Text>
            <TextInput value={addressDraft.streetLocality} onChangeText={value => updatePrimaryAddressDraft('streetLocality', value)} placeholder={language === 'en' ? 'Street / Locality' : 'गली / मोहल्ला'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'Village / City' : 'गांव / शहर'}</Text>
            <TextInput value={addressDraft.villageCity} onChangeText={value => updatePrimaryAddressDraft('villageCity', value)} placeholder={language === 'en' ? 'Village / City' : 'गांव / शहर'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'Post Office' : 'पोस्ट ऑफिस'}</Text>
            <TextInput value={addressDraft.postOffice} onChangeText={value => updatePrimaryAddressDraft('postOffice', value)} placeholder={language === 'en' ? 'Post Office' : 'पोस्ट ऑफिस'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'District' : 'जिला'}</Text>
            <TextInput value={addressDraft.district} onChangeText={value => updatePrimaryAddressDraft('district', value)} placeholder={language === 'en' ? 'District' : 'जिला'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'State' : 'राज्य'}</Text>
            <TextInput value={addressDraft.state} onChangeText={value => updatePrimaryAddressDraft('state', value)} placeholder={language === 'en' ? 'State' : 'राज्य'} style={styles.input} />

            <Text style={styles.editLabel}>{language === 'en' ? 'Landmark (optional)' : 'पहचान की जगह (वैकल्पिक)'}</Text>
            <TextInput value={addressDraft.landmark} onChangeText={value => updatePrimaryAddressDraft('landmark', value)} placeholder={language === 'en' ? 'Landmark (optional)' : 'पहचान की जगह (वैकल्पिक)'} style={styles.input} />

            <Text style={styles.editLabel}>PIN Code</Text>
            <TextInput
              value={addressDraft.pinCode}
              onChangeText={value => updatePrimaryAddressDraft('pinCode', value.replace(/\D/g, '').slice(0, 6))}
              placeholder={t('pinCode')}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.input}
            />

            {button(
              language === 'en' ? 'Save / Update Home GPS Location' : 'घर की GPS लोकेशन सेव / अपडेट करें',
              async () => {
                try {
                  const location = await getCustomerLocation();
                  setAddressDraft(previous => ({...previous, ...location}));
                  Alert.alert(
                    language === 'en' ? 'GPS captured' : 'GPS मिल गई',
                    language === 'en' ? 'This GPS will be saved with your home address.' : 'यह GPS आपके घर के पते के साथ सेव होगी।',
                  );
                } catch (error) {
                  Alert.alert(language === 'en' ? 'Location Error' : 'लोकेशन की समस्या', error.message);
                }
              },
            )}
            <Text style={styles.muted}>
              {addressDraft.customer_lat != null && addressDraft.customer_lng != null
                ? (language === 'en' ? 'Home GPS is ready to save.' : 'घर की GPS सेव करने के लिए तैयार है।')
                : (language === 'en' ? 'Saved GPS will be reused for the same address; a changed address needs a new GPS fix.' : 'उसी पते की सेव GPS दोबारा इस्तेमाल होगी; पता बदलने पर नई GPS लोकेशन ली जाएगी।')}
            </Text>

            {button(language === 'en' ? 'Save Home Address' : 'घर का पूरा पता सेव करें', saveCustomerProfile, true)}
          </>
        )}
        <View style={styles.dividerLine} />

        {screen === 'addresses' && (
          <>
        <Text style={styles.title}>
          {language === 'en' ? 'Saved Addresses' : 'सेव किए गए पते'}
        </Text>
        <Text style={styles.muted}>
          {language === 'en' ? 'Choose the address to use for the next order.' : 'अगले ऑर्डर के लिए अपना सेव किया हुआ पता चुनें।'}
        </Text>
        {button(language === 'en' ? 'Add New Address' : 'नया पता जोड़ें', startNewAddress, true)}
        {savedAddresses.filter(item => String(item.id) !== String(selectedAddressId)).map(item => (
          <View key={item.id} style={[styles.card, selectedAddressId === item.id && styles.selectedLanguage]}>
            <TouchableOpacity onPress={() => selectSavedAddress(item.id)}>
              <Text style={styles.item}>{item.label || (language === 'en' ? 'Saved address' : 'सेव पता')}</Text>
              <Text>{item.address}</Text>
              <Text style={styles.muted}>PIN: {item.pinCode || profilePinCode || '-'}</Text>
              {selectedAddressId === item.id ? <Text style={styles.statusText}>✓ {language === 'en' ? 'Selected' : 'चुना गया'}</Text> : null}
            </TouchableOpacity>
            {button(language === 'en' ? 'Edit Address' : 'पता एडिट करें', () => openAddressEditor(item))}
            {button(language === 'en' ? 'Delete Address' : 'पता डिलीट करें', () => {
              Alert.alert(language === 'en' ? 'Delete address' : 'पता डिलीट करें',
                language === 'en' ? 'Delete this saved address?' : 'क्या यह सेव किया हुआ पता डिलीट करना चाहते हैं?',
                [{text: language === 'en' ? 'Cancel' : 'रद्द करें', style: 'cancel'},
                 {text: language === 'en' ? 'Delete' : 'डिलीट करें', style: 'destructive', onPress: () => deleteSavedAddress(item)}]);
            })}
            {button(language === 'en' ? 'Save GPS for this address' : 'इस पते की GPS लोकेशन सेव करें', async () => {
              try {
                const cleanPhone = profilePhone.replace(/\D/g, '');
                const cleanAddress = item.address.trim().toLowerCase().replace(/\s+/g, ' ');
                const cleanPin = String(item.pinCode || profilePinCode || '').replace(/\D/g, '');
                const locationKey = `rationsetu_customer_home_location_v1:${cleanPhone}:${cleanAddress}:${cleanPin}`;
                const legacyLocationKey = `rationsetu_customer_home_location_v1:${cleanPhone}:${cleanAddress}`;
                const serverLocation = item.customer_lat != null && item.customer_lng != null
                  ? JSON.stringify({customer_lat: item.customer_lat, customer_lng: item.customer_lng}) : null;
                const existingLocation = (await AsyncStorage.getItem(locationKey)) || (await AsyncStorage.getItem(legacyLocationKey)) || serverLocation;
                if (existingLocation) {
                  const savedGps = JSON.parse(existingLocation);
                  const synced = await apiRequest('/api/device/addresses/' + encodeURIComponent(item.id), {
                    method: 'PUT', headers: {'x-device-id': deviceId},
                    body: JSON.stringify({address: item.address, pin_code: cleanPin, label: item.label, ...savedGps}),
                  });
                  if (!synced.success) throw new Error(synced.message || 'GPS सेव नहीं हुई।');
                  if (!(await AsyncStorage.getItem(locationKey))) await AsyncStorage.setItem(locationKey, existingLocation);
                  Alert.alert(language === 'en' ? 'Already Saved' : 'पहले से सेव है', language === 'en' ? 'GPS for this address is already saved and will be reused.' : 'इस पते की GPS पहले से सेव है और आगे उसी का इस्तेमाल होगा।');
                  return;
                }
                const location = await getCustomerLocation();
                const savedLocation = await apiRequest('/api/device/addresses/' + encodeURIComponent(item.id), {
                  method: 'PUT', headers: {'x-device-id': deviceId},
                  body: JSON.stringify({address: item.address, pin_code: cleanPin, label: item.label, ...location}),
                });
                if (!savedLocation.success) throw new Error(savedLocation.message || 'GPS सेव नहीं हुई।');
                await AsyncStorage.setItem(locationKey, JSON.stringify(location));
                setSavedAddresses(previous => previous.map(entry => String(entry.id) === String(item.id) ? {...entry, ...location} : entry));
                Alert.alert(language === 'en' ? 'Location Saved' : 'लोकेशन सेव हो गई', item.label || item.address);
              } catch (error) {
                Alert.alert(language === 'en' ? 'Location Error' : 'लोकेशन की समस्या', error.message);
              }
            })}
          </View>
        ))}
          </>
        )}
        {screen === 'addAddress' && (
          <View style={styles.card}>
            <Text style={styles.editLabel}>{editingAddressId ? (language === 'en' ? 'Edit saved address' : 'सेव पता एडिट करें') : (language === 'en' ? 'Add a new address' : 'नया पता जोड़ें')}</Text>
            <TextInput value={addressDraft.label} onChangeText={value => updateAddressDraft('label', value)} placeholder={language === 'en' ? 'Address name / label (Home, Work)' : 'पते का नाम / लेबल (घर, काम)'} style={styles.input} />
            <TextInput value={addressDraft.mobile} onChangeText={value => updateAddressDraft('mobile', value.replace(/\\D/g, '').slice(0,10))} placeholder={language === 'en' ? '10-digit mobile number' : '10 अंकों का मोबाइल नंबर'} keyboardType="phone-pad" maxLength={10} style={styles.input} />
            <TextInput value={addressDraft.houseFlat} onChangeText={value => updateAddressDraft('houseFlat', value)} placeholder={language === 'en' ? 'House / Flat number' : 'मकान / फ्लैट नंबर'} style={styles.input} />
            <TextInput value={addressDraft.streetLocality} onChangeText={value => updateAddressDraft('streetLocality', value)} placeholder={language === 'en' ? 'Street / Locality' : 'गली / मोहल्ला'} style={styles.input} />
            <TextInput value={addressDraft.villageCity} onChangeText={value => updateAddressDraft('villageCity', value)} placeholder={language === 'en' ? 'Village / City' : 'गांव / शहर'} style={styles.input} />
            <TextInput value={addressDraft.postOffice} onChangeText={value => updateAddressDraft('postOffice', value)} placeholder={language === 'en' ? 'Post Office' : 'पोस्ट ऑफिस'} style={styles.input} />
            <TextInput value={addressDraft.district} onChangeText={value => updateAddressDraft('district', value)} placeholder={language === 'en' ? 'District' : 'जिला'} style={styles.input} />
            <TextInput value={addressDraft.state} onChangeText={value => updateAddressDraft('state', value)} placeholder={language === 'en' ? 'State' : 'राज्य'} style={styles.input} />
            <TextInput value={addressDraft.landmark} onChangeText={value => updateAddressDraft('landmark', value)} placeholder={language === 'en' ? 'Landmark (optional)' : 'पहचान की जगह (वैकल्पिक)'} style={styles.input} />
            <TextInput value={addressDraft.pinCode} onChangeText={value => updateAddressDraft('pinCode', value.replace(/\\D/g, '').slice(0,6))} placeholder={language === 'en' ? '6-digit PIN Code' : '6 अंकों का PIN Code'} keyboardType="number-pad" maxLength={6} style={styles.input} />
            {button(language === 'en' ? 'Save / Update Current GPS Location' : 'मौजूदा GPS लोकेशन सेव / अपडेट करें', async () => {
              try {
                const location = await getCustomerLocation();
                setAddressDraft(previous => ({...previous, ...location}));
                Alert.alert(language === 'en' ? 'GPS captured' : 'GPS मिल गई', language === 'en' ? 'This location will be saved with the address.' : 'यह लोकेशन पते के साथ सेव होगी।');
              } catch (error) {
                Alert.alert(language === 'en' ? 'Location Error' : 'लोकेशन की समस्या', error.message);
              }
            })}
            <Text style={styles.muted}>{addressDraft.customer_lat != null ? (language === 'en' ? 'GPS location ready to save.' : 'GPS लोकेशन सेव करने के लिए तैयार है।') : (language === 'en' ? 'GPS will be requested when you save this address.' : 'पता सेव करते समय GPS की अनुमति मांगी जाएगी।')}</Text>
            {button(editingAddressId ? (language === 'en' ? 'Update Address' : 'पता अपडेट करें') : (language === 'en' ? 'Save New Address' : 'नया पता सेव करें'), saveAdditionalAddress, true)}
            {button(language === 'en' ? 'Cancel' : 'रद्द करें', () => { setEditingAddressId(''); setScreen('addresses'); })}
          </View>
        )}
        {screen === 'addresses' && (
          <>
        <View style={styles.dividerLine} />

        <Text style={styles.title}>
          {language === 'en' ? 'Delivery Address' : 'डिलीवरी का पता'}
        </Text>

        <Text style={styles.muted}>
          {language === 'en'
            ? 'Use another address for a particular order if needed.'
            : 'जरूरत पड़ने पर किसी ऑर्डर के लिए दूसरा पता इस्तेमाल करें।'}
        </Text>

        <TouchableOpacity
          style={styles.alternateAddressToggle}
          onPress={() => setUseAlternateAddress(value => !value)}>
          <View style={[
            styles.toggleSquare,
            useAlternateAddress && styles.toggleSquareSelected,
          ]}>
            {useAlternateAddress ? (
              <Text style={styles.toggleTick}>✓</Text>
            ) : null}
          </View>
          <Text style={styles.item}>
            {language === 'en'
              ? 'Deliver to a different address'
              : 'दूसरे पते पर डिलीवरी करें'}
          </Text>
        </TouchableOpacity>

        {useAlternateAddress && (
          <TextInput
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder={
              language === 'en'
                ? 'Enter alternate delivery address'
                : 'दूसरा डिलीवरी पता लिखें'
            }
            multiline
            style={[styles.input, styles.multilineInput]}
          />
        )}
          </>
        )}
        {screen === 'languageSettings' && (
          <>
        <View style={styles.dividerLine} />

        <Text style={styles.title}>
          {language === 'en' ? 'Settings' : 'सेटिंग्स'}
        </Text>
        <Text style={styles.item}>{t('language')} / Language</Text>
        <Text style={styles.muted}>{t('chooseLanguage')}</Text>
        <TouchableOpacity
          onPress={() => {
            setLanguage('hi');
            AsyncStorage.setItem(LANGUAGE_KEY, 'hi').catch(error => console.log('Language save error:', error));
            Alert.alert('भाषा', translations.hi.savedLanguage);
          }}
          style={[styles.languageOption, language === 'hi' && styles.selectedLanguage]}>
          <Text style={styles.languageText}>हिन्दी</Text>
          <Text style={styles.languageMark}>{language === 'hi' ? '✓' : ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {
            setLanguage('en');
            AsyncStorage.setItem(LANGUAGE_KEY, 'en').catch(error => console.log('Language save error:', error));
            Alert.alert('Language', translations.en.savedLanguage);
          }}
          style={[styles.languageOption, language === 'en' && styles.selectedLanguage]}>
          <Text style={styles.languageText}>English</Text>
          <Text style={styles.languageMark}>{language === 'en' ? '✓' : ''}</Text>
        </TouchableOpacity>
          </>
        )}
        {screen === 'locationSettings' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Saved location and GPS' : 'सेव लोकेशन और GPS'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Your saved address GPS is reused for future orders. Manage saved addresses and GPS below.' : 'आपके पते की सेव की गई GPS लोकेशन आगे के ऑर्डर में दोबारा इस्तेमाल होगी। नीचे अपने पते और GPS मैनेज करें।'}</Text>
            {button(language === 'en' ? 'Manage Addresses and GPS' : 'पते और GPS मैनेज करें', () => setScreen('addresses'), true)}
          </View>
        )}
        {screen === 'notificationsSettings' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Notifications' : 'नोटिफिकेशन'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Order updates are shown in the app. You can manage BILJEO notification permission from your phone Settings.' : 'ऑर्डर अपडेट ऐप में दिखते हैं। BILJEO की नोटिफिकेशन अनुमति आप फोन की Settings में मैनेज कर सकते हैं।'}</Text>
            {button(language === 'en' ? 'Open Phone Settings' : 'फोन सेटिंग्स खोलें', () => Linking.openSettings())}
          </View>
        )}
        {screen === 'privacy' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Privacy Policy' : 'प्राइवेसी पॉलिसी'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Read how BILJEO handles customer profile, address, location and order information.' : 'जानें कि BILJEO ग्राहक की प्रोफाइल, पता, लोकेशन और ऑर्डर की जानकारी कैसे संभालता है।'}</Text>
            {button(language === 'en' ? 'Open Privacy Policy' : 'प्राइवेसी पॉलिसी खोलें', () => Linking.openURL('https://sites.google.com/view/rationsetu/home?authuser=1'), true)}
          </View>
        )}
        {screen === 'terms' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Terms and Conditions' : 'नियम और शर्तें'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Orders are subject to product availability and the delivery details shown at checkout. Payment is currently Cash on Delivery. Please provide an accurate delivery address and contact number.' : 'ऑर्डर सामान की उपलब्धता और चेकआउट पर दिखाई गई डिलीवरी जानकारी के अनुसार पूरे किए जाएंगे। फिलहाल भुगतान डिलीवरी पर नकद (COD) है। कृपया सही डिलीवरी पता और मोबाइल नंबर दें।'}</Text>
          </View>
        )}
        {screen === 'paymentInfo' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Cash on Delivery (COD)' : 'डिलीवरी पर नकद भुगतान (COD)'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Cash on Delivery is the currently available payment method. Pay the delivery amount when your order arrives.' : 'फिलहाल भुगतान का तरीका Cash on Delivery (COD) है। ऑर्डर मिलने पर डिलीवरी के समय भुगतान करें।'}</Text>
          </View>
        )}
        {screen === 'customerCare' && (
          <View style={styles.supportBox}>
            <Text style={styles.supportTitle}>{language === 'en' ? 'Customer Care' : 'कस्टमर केयर'}</Text>
            {button(t('callSupport'), callSupport, true)}
            {button(t('contactWhatsApp'), openWhatsApp)}
          </View>
        )}
        {screen === 'contactSupport' && (
          <View style={styles.supportBox}>
            <Text style={styles.supportTitle}>{language === 'en' ? 'Contact Support' : 'सहायता से संपर्क करें'}</Text>
            {button(t('emailSupport'), openSupportEmail, true)}
            <Text style={styles.supportDetail}>{SUPPORT_EMAIL}</Text>
          </View>
        )}
        {screen === 'complaints' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Register a Complaint' : 'शिकायत दर्ज करें'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'For an order or delivery complaint, contact BILJEO support and include your order number and complaint details.' : 'ऑर्डर या डिलीवरी की शिकायत के लिए BILJEO सहायता से संपर्क करें और अपना ऑर्डर नंबर तथा शिकायत का विवरण दें।'}</Text>
            {button(t('emailSupport'), openSupportEmail, true)}
            {button(t('callSupport'), callSupport)}
          </View>
        )}
        {screen === 'faq' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'How do I place an order?' : 'ऑर्डर कैसे करें?'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Choose products, add them to your cart, enter your name, mobile number and delivery address, then place the COD order.' : 'सामान चुनें, कार्ट में जोड़ें, अपना नाम, मोबाइल नंबर और डिलीवरी पता भरें, फिर COD ऑर्डर करें।'}</Text>
            <Text style={styles.item}>{language === 'en' ? 'How can I check order status?' : 'ऑर्डर का स्टेटस कैसे देखें?'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Open My Orders from Settings to view order status and updates.' : 'ऑर्डर का स्टेटस और अपडेट देखने के लिए Settings में My Orders खोलें।'}</Text>
          </View>
        )}
        {screen === 'privacySecurity' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Privacy and Security' : 'प्राइवेसी और सुरक्षा'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'Keep your phone secure. Your order history and saved addresses are linked to this device identity. Read the Privacy Policy for details.' : 'अपने फोन को सुरक्षित रखें। आपके ऑर्डर इतिहास और सेव पते इस डिवाइस की पहचान से जुड़े हैं। अधिक जानकारी के लिए प्राइवेसी पॉलिसी पढ़ें।'}</Text>
            {button(language === 'en' ? 'Open Privacy Policy' : 'प्राइवेसी पॉलिसी खोलें', () => setScreen('privacy'), true)}
          </View>
        )}
        {screen === 'refundPolicy' && (
          <View style={styles.card}>
            <Text style={styles.item}>{language === 'en' ? 'Refund and Cancellation Policy' : 'रिफंड और कैंसिलेशन पॉलिसी'}</Text>
            <Text style={styles.muted}>{language === 'en' ? 'You may request cancellation before the order is processed. For an incorrect, damaged or missing item, contact support with your order number and details. Any refund or adjustment is reviewed by BILJEO support.' : 'ऑर्डर प्रोसेस होने से पहले आप कैंसिलेशन का अनुरोध कर सकते हैं। गलत, खराब या सामान कम मिलने पर ऑर्डर नंबर और विवरण के साथ सहायता से संपर्क करें। रिफंड या समायोजन की जाँच BILJEO सहायता करेगी।'}</Text>
            {button(t('emailSupport'), openSupportEmail, true)}
          </View>
        )}
        {screen === 'support' && (
          <>
        <View style={styles.supportBox}>
          <Text style={styles.supportTitle}>{t('helpSupport')}</Text>
          {button(t('contactWhatsApp'), openWhatsApp, true)}
          {button(t('callSupport'), callSupport)}
          {button(t('emailSupport'), openSupportEmail)}
          <Text style={styles.supportDetail}>{SUPPORT_EMAIL}</Text>
        </View>
          </>
        )}
        {screen === 'about' && (
          <>
        <View style={styles.card}>
          <Text style={styles.item}>{language === 'en' ? 'About BILJEO' : 'BILJEO के बारे में'}</Text>
          <Text style={styles.muted}>
            {language === 'en'
              ? 'BILJEO helps customers order grocery items for home delivery.'
              : 'BILJEO ग्राहकों को घर पर सामान मंगाने की सुविधा देता है।'}
          </Text>
        </View>
          </>
        )}
        {button(
          screen === 'addAddress'
            ? (language === 'en' ? 'Back to Other Addresses' : 'दूसरे पतों पर वापस जाएँ')
            : screen === 'customerDetails'
              ? (language === 'en' ? 'Back to Current Address' : 'वर्तमान पते पर वापस जाएँ')
              : (language === 'en' ? 'Back to Profile' : 'प्रोफाइल पर वापस जाएँ'),
          () => setScreen(screen === 'addAddress' ? 'addresses' : screen === 'customerDetails' ? 'currentAddress' : 'profile'),
        )}
      </ScrollView>
    )}

    {screen === 'success' && (
      <View style={styles.body}>
        <Text style={styles.title}>✓ {t('orderSuccess')}</Text>
        <Text style={styles.muted}>{t('orderSaved')}</Text>
        {button(t('goHome'), () => setScreen('home'), true)}
        {button(t('seeOrders'), () => setScreen('myorders'))}
      </View>
    )}

    {screen === 'myorders' && (
      <ScrollView style={styles.body}>
        <Text style={styles.title}>{t('orderHistory')}</Text>
        <Text style={styles.muted}>
          {language === 'en'
            ? 'Orders saved on this phone are shown below.'
            : 'इस फोन में सेव हुए आपके पुराने और नए ऑर्डर यहाँ दिखेंगे।'}
        </Text>

        {data.orders.map(order => (
          <View style={styles.card} key={order.id}>
            <Text style={styles.item}>Order #{order.id}</Text>

            <Text style={styles.statusText}>
              {t('status')}: {statusLabel(order.status)}
            </Text>

            {order.cancellationReason ? (
              <Text>
                {t('cancellationReason')}: {order.cancellationReason}
              </Text>
            ) : null}

            <Text>{t('customer')}: {order.customer || '-'}</Text>
            <Text>{t('mobile')}: {order.phone || '-'}</Text>
            <Text>{t('address')}: {order.address || '-'}</Text>

            {renderBillingBreakdown(order)}

            <Text>{t('payment')}: {order.payment || 'COD'}</Text>
            <Text style={styles.muted}>{order.createdAt || ''}</Text>

            {Array.isArray(order.statusHistory) &&
              order.statusHistory.length > 0 && (
                <View style={styles.historyBox}>
                  <Text style={styles.editLabel}>
                    {language === 'en' ? 'Order progress' : 'ऑर्डर की प्रगति'}
                  </Text>

                  {order.statusHistory.map((entry, index) => (
                    <Text key={`${order.id}-history-${index}`}>
                      • {statusLabel(entry.status || entry.new_status || '')}
                      {entry.created_at || entry.createdAt
                        ? ` — ${entry.created_at || entry.createdAt}`
                        : ''}
                    </Text>
                  ))}
                </View>
              )}

            <View style={styles.actionRow}>
              {button(t('refreshStatus'), () => refreshCustomerOrder(order))}

              {!['Delivered', 'Cancelled'].includes(order.status) &&
                button(t('cancelOrder'), () => cancelCustomerOrder(order))}
            </View>
          </View>
        ))}

        {data.orders.length === 0 && (
          <Text style={styles.muted}>{t('noOrderForPhone')}</Text>
        )}

        {ordersReturnScreen === 'profile'
          ? button(language === 'en' ? 'Back to Profile' : 'प्रोफाइल पर वापस जाएँ', () => { setOrdersReturnScreen('home'); setScreen('profile'); }, true)
          : button(t('goHome'), () => setScreen('home'), true)}
           </ScrollView>
    )}
    {screen === 'adminLogin' && (
  <ScrollView style={styles.body}>
    <Text style={styles.title}>{t('adminLogin')}</Text>
    {field(adminId, setAdminId, t('adminId'))}
    {field(adminPassword, setAdminPassword, t('adminPassword'), 'default', true)}
    {button(t('adminLogin'), adminLogin, true, loading)}
    {button(t('goHome'), () => setScreen('home'))}
  </ScrollView>
)}

{screen === 'shopManagement' && (
  <ScrollView style={styles.body}>
    <Text style={styles.title}>{language === 'en' ? 'Shop Management' : 'दुकान मैनेजमेंट'}</Text>
    <View style={styles.card}>
      <Text style={styles.item}>{language==='en'?'Total shops':'कुल दुकानें'}: {businessData.shops.length}</Text>
      <Text>{language==='en'?'Active':'चालू'}: {businessData.activeCount} | {language==='en'?'Inactive':'बंद'}: {businessData.inactiveCount}</Text>
    </View>
    <Text style={styles.title}>{language==='en'?'Add a new shop':'नई दुकान जोड़ें'}</Text>
    {field(newBusinessShopName,setNewBusinessShopName,language==='en'?'Shop name':'दुकान का नाम')}
    {field(newBusinessShopAddress,setNewBusinessShopAddress,language==='en'?'Shop address':'दुकान का पता')}
    {button(language==='en'?'Add shop':'नई दुकान जोड़ें',addBusinessShop,true,businessLoading)}
    {button(language==='en'?'Refresh shops':'दुकानें रिफ्रेश करें',()=>loadBusinessSummary(),false,businessLoading)}
    <Text style={styles.title}>{language==='en'?'All shops':'सभी दुकानें'}</Text>
    {businessData.shops.map(shop=><View style={styles.card} key={shop.id}>
      <Text style={styles.item}>{shop.shop_number}. {shop.name}</Text>
      <Text>{shop.address||'-'}</Text>
      <Text>{language==='en'?'Status':'स्थिति'}: {shop.is_active?(language==='en'?'Active':'चालू'):(language==='en'?'Inactive':'बंद')}</Text>
      {button(shop.is_active?(language==='en'?'Deactivate':'दुकान बंद करें'):(language==='en'?'Activate':'दुकान चालू करें'),()=>toggleBusinessShop(shop),false,businessLoading)}
    </View>)}
    <Text style={styles.title}>{language==='en'?'Assign orders to shops':'ऑर्डर को दुकान से जोड़ें'}</Text>
    {data.orders.filter(order=>{
      const link=businessData.orderLinks.find(item=>String(item.order_id)===String(order.id));
      return !['Delivered','Cancelled'].includes(order.status) || (order.status==='Delivered' && (!link || link.assignment_source==='legacy'));
    }).map(order=>{
      const link=businessData.orderLinks.find(item=>String(item.order_id)===String(order.id));
      return <View style={styles.card} key={`business-order-${order.id}`}>
        <Text style={styles.item}>#{order.id} · {order.customer||'-'}</Text>
        <Text>{language==='en'?'Current shop':'अभी जुड़ी दुकान'}: {businessData.shops.find(shop=>shop.id===link?.shop_id)?.name||(language==='en'?'Not assigned':'नहीं जुड़ी')}</Text>
        {link?.assignment_source==='legacy'?<Text style={styles.statusText}>{language==='en'?'Old assignment unverified — select the correct shop again':'पुरानी दुकान की एंट्री सत्यापित नहीं — सही दुकान फिर से चुनें'}</Text>:null}
        <Text style={styles.muted}>{language==='en'?'Select a shop:':'दुकान चुनें:'}</Text>
        <View style={styles.actionRow}>{businessData.shops.filter(shop=>shop.is_active).map(shop=>button(shop.name,()=>assignOrderToBusinessShop(order.id,shop.id),false,businessLoading))}</View>
      </View>;
    })}
    {button(language==='en'?'Back to Admin Panel':'एडमिन पैनल पर वापस जाएँ',()=>setScreen('admin'),true)}
  </ScrollView>
)}

{screen === 'accounting' && (
  <ScrollView style={styles.body}>
    <Text style={styles.title}>{language === 'en' ? 'Full Accounts' : 'पूरा हिसाब-किताब'}</Text>
    <View style={styles.card}>
      <Text>{language==='en'?'Shop sales':'कुल दुकान बिक्री'}: {money(businessData.totals.shopGross)}</Text>
      <Text>{language==='en'?'Shopkeepers 97%':'दुकानदार 97%'}: {money(businessData.totals.shopkeeper)}</Text>
      <Text>{language==='en'?'BILJEO commission 3%':'BILJEO कमीशन 3%'}: {money(businessData.totals.platform)}</Text>
      <Text>{language==='en'?'BILJEO app fee (₹5 per delivered order)':'BILJEO ऐप फीस (हर डिलीवर ऑर्डर पर ₹5)'}: {money(businessData.totals.appFee)}</Text>
      <Text>{language==='en'?'Received from shops':'दुकानों से प्राप्त'}: {money(businessData.totals.platformPaid)}</Text>
      <Text style={styles.statusText}>{language==='en'?'Outstanding':'दुकानों से बाकी'}: {money(businessData.totals.platformOutstanding)}</Text>
      <Text>{language==='en'?'Delivery + weight charges':'डिलीवरी + वजन शुल्क'}: {money(businessData.totals.deliveryGross)}</Text>
      <Text>{language==='en'?'Delivery persons 90%':'डिलीवरी बॉय 90%'}: {money(businessData.totals.deliveryPerson)}</Text>
      <Text>{language==='en'?'BILJEO delivery 10%':'BILJEO डिलीवरी 10%'}: {money(businessData.totals.deliveryPlatform)}</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.item}>{language==='en'?'Order status overview':'ऑर्डर स्थिति का पूरा सार'}</Text>
      <Text>{language==='en'?'Orders today':'आज के ऑर्डर'}: {data.orders.filter(order=>order.createdAt && new Date(order.createdAt).toDateString()===new Date().toDateString()).length}</Text>
      <Text>{language==='en'?'Delivered':'डिलीवर'}: {data.orders.filter(order=>order.status==='Delivered').length}</Text>
      <Text>{language==='en'?'Cancelled':'रद्द'}: {data.orders.filter(order=>order.status==='Cancelled').length}</Text>
      <Text>{language==='en'?'Pending / in progress':'बाकी / चल रहे'}: {data.orders.filter(order=>!['Delivered','Cancelled'].includes(order.status)).length}</Text>
    </View>
    <Text style={styles.title}>{language==='en'?'Shop-wise accounts and payments':'दुकान के हिसाब और जमा भुगतान'}</Text>
    {businessData.shops.map(shop=>{
      const totals=businessData.shopTotals[shop.id]||{};
      return <View style={styles.card} key={shop.id}>
        <Text style={styles.item}>{shop.shop_number}. {shop.name}</Text>
        <Text>{language==='en'?'Sales':'कुल बिक्री'}: {money(totals.shopGross)}</Text>
        <Text>{language==='en'?'Shopkeeper 97%':'दुकानदार 97%'}: {money(totals.shopkeeper)}</Text>
        <Text>BILJEO 3%: {money(totals.platform)}</Text>
        <Text>{language==='en'?'BILJEO app fee':'BILJEO ऐप फीस'}: {money(totals.appFee)}</Text>
        <Text>{language==='en'?'Paid':'जमा'}: {money(totals.platformPaid)}</Text>
        {totals.platformAdvance>0?<Text>{language==='en'?'Advance/extra paid':'अग्रिम/ज्यादा जमा'}: {money(totals.platformAdvance)}</Text>:null}
        <Text style={styles.statusText}>{language==='en'?'Outstanding':'बाकी'}: {money(totals.platformOutstanding)}</Text>
        <Text>{language==='en'?'Delivery + weight charges':'डिलीवरी + वजन शुल्क'}: {money(totals.deliveryGross)}</Text>
        <Text>{language==='en'?'Delivery person 90%':'डिलीवरी बॉय 90%'}: {money(totals.deliveryPerson)}</Text>
        <Text>{language==='en'?'BILJEO delivery 10%':'BILJEO डिलीवरी 10%'}: {money(totals.deliveryPlatform)}</Text>
        <Text style={styles.editLabel}>{language==='en'?'Record commission payment received':'कमीशन भुगतान जमा करें'}</Text>
        <TextInput value={String(businessPaymentDrafts[shop.id]||'')} onChangeText={value=>setBusinessPaymentDrafts(prev=>({...prev,[shop.id]:value}))} placeholder={language==='en'?'Amount received ₹':'प्राप्त राशि ₹'} keyboardType="decimal-pad" style={styles.input}/>
        {button(language==='en'?'Save payment':'भुगतान जमा करें',()=>recordBusinessPayment(shop),false,businessLoading)}
      </View>;
    })}
    <Text style={styles.title}>{language==='en'?'Payment history':'दुकानों से मिले भुगतान की पूरी सूची'}</Text>
    {businessData.settlements.map(payment=><View style={styles.card} key={payment.id}>
      <Text style={styles.item}>{businessData.shops.find(shop=>shop.id===payment.shop_id)?.name||'दुकान'} · {money(payment.amount)}</Text>
      <Text>{language==='en'?'Date':'तारीख'}: {payment.entry_date?new Date(payment.entry_date).toLocaleString():payment.paid_at?new Date(payment.paid_at).toLocaleString():'-'}</Text>
      {payment.note?<Text>{payment.note}</Text>:null}
    </View>)}
    <Text style={styles.title}>{language==='en'?'All account entries':'हिसाब की सभी एंट्री'}</Text>
    {businessData.entries.map(entry=><View style={styles.card} key={entry.id}>
      <Text style={styles.item}>{entry.entry_type==='delivery'?(language==='en'?'Delivery':'डिलीवरी'):entry.entry_type==='app_fee'?(language==='en'?'App fee':'ऐप फीस'):(language==='en'?'Shop sale':'दुकान बिक्री')} · {money(entry.gross_amount)}</Text>
      <Text>{language==='en'?'Date':'तारीख'}: {entry.entry_date?new Date(entry.entry_date).toLocaleString():'-'}</Text>
      <Text>{language==='en'?'Shop':'दुकान'}: {businessData.shops.find(shop=>shop.id===entry.shop_id)?.name||'—'}</Text>
      {entry.source_order_id?<Text>{language==='en'?'Order':'ऑर्डर'}: #{entry.source_order_id}</Text>:null}
      {entry.note?<Text>{entry.note}</Text>:null}
      {entry.entry_type==='delivery'?<Text>{language==='en'?'Delivery person':'डिलीवरी बॉय'}: {money(entry.delivery_person_amount)} | BILJEO: {money(entry.delivery_platform_amount)}{Number(entry.weight_surcharge_amount||0)>0? ` | ${language==='en'?'Weight surcharge':'वजन शुल्क'}: ${money(entry.weight_surcharge_amount)}`:''}</Text>:entry.entry_type==='app_fee'?<Text>{language==='en'?'BILJEO app fee':'BILJEO ऐप फीस'}: {money(entry.app_fee_amount??entry.gross_amount)}</Text>:<Text>{language==='en'?'Shopkeeper':'दुकानदार'}: {money(entry.shopkeeper_amount)} | BILJEO: {money(entry.platform_amount)}</Text>}
    </View>)}
    <Text style={styles.title}>{language==='en'?'Order audit and cancellation reasons':'ऑर्डर रिकॉर्ड और रद्द करने के कारण'}</Text>
    {data.orders.map(order=><View style={styles.card} key={`account-order-${order.id}`}>
      <Text style={styles.item}>#{order.id} · {order.customer||'-'} · {statusLabel(order.status)}</Text>
      <Text>{language==='en'?'Date':'तारीख'}: {order.createdAt||'-'}</Text>
      <Text>{language==='en'?'Product amount':'सामान की राशि'}: {money(order.itemSubtotal)}</Text>
      <Text>{language==='en'?'Delivery + weight':'डिलीवरी + वजन'}: {money(Number(order.deliveryCharge||0)+Number(order.weightSurcharge||0))}</Text>
      <Text>{language==='en'?'App fee':'ऐप फीस'}: {money(order.appFee)}</Text>
      {order.cancellationReason?<Text>{language==='en'?'Cancellation reason':'रद्द करने का कारण'}: {order.cancellationReason}</Text>:null}
    </View>)}
    {button(language==='en'?'Refresh accounts':'हिसाब रिफ्रेश करें',()=>Promise.all([loadBusinessSummary(),loadAdminOrders()]),false,businessLoading)}
    {button(language==='en'?'Back to Admin Panel':'एडमिन पैनल पर वापस जाएँ',()=>setScreen('admin'),true)}
  </ScrollView>
)}

{screen === 'admin' && (
  <ScrollView style={styles.body}>
    <Text style={styles.title}>{t('adminPanel')}</Text>

    <View style={styles.adminSummary}>
      <Text style={styles.item}>
        {t('orderCount')}: {data.orders.length}
      </Text>
    </View>

    {button(t('refreshOrders'), () => loadAdminOrders(), true, loading)}
    {button(language === 'en' ? 'Shop Management' : 'दुकान मैनेजमेंट', openShopManagement, true, businessLoading)}
    {button(language === 'en' ? 'Full Accounts' : 'पूरा हिसाब-किताब', openAccounting, true, businessLoading)}

    <Text style={styles.title}>{t('adminOrders')}</Text>

    {data.orders.map(order => (
      <View style={styles.card} key={`admin-${order.id}`}>
        <Text style={styles.item}>Order #{order.id}</Text>
        <Text>{t('customer')}: {order.customer || '-'}</Text>
        <Text>{t('mobile')}: {order.phone || '-'}</Text>
        <Text>{t('address')}: {order.address || '-'}</Text>

        {renderBillingBreakdown(order)}
        <Text>{t('payment')}: {order.payment || 'COD'}</Text>

        <Text style={styles.statusText}>
          {t('status')}: {statusLabel(order.status)}
        </Text>

        {order.status === 'Cancelled' &&
          order.cancellationReason &&
          button(
            t('reasonView'),
            () => Alert.alert(t('cancellationReason'), order.cancellationReason),
          )}

        <Text style={styles.muted}>{order.createdAt || ''}</Text>

        <View style={styles.actionRow}>
          {button(t('accept'), () => updateOrderStatus(order.id, 'Accepted'), false, loading)}
          {button(t('preparing'), () => updateOrderStatus(order.id, 'Preparing'), false, loading)}
        </View>

        <View style={styles.actionRow}>
          {button(t('outForDelivery'), () => updateOrderStatus(order.id, 'Out for Delivery'), false, loading)}
          {button(t('delivered'), () => updateOrderStatus(order.id, 'Delivered'), false, loading)}
        </View>

        {order.status !== 'Delivered' &&
          order.status !== 'Cancelled' &&
          button(t('cancel'), () => updateOrderStatus(order.id, 'Cancelled'), false, loading)}
      </View>
    ))}

    {data.orders.length === 0 && (
      <Text style={styles.muted}>{t('noOrders')}</Text>
    )}    <Text style={styles.title}>{t('offers')}</Text>
    <Text style={styles.editLabel}>
      {editingOfferId ? t('editOffer') : t('addOffer')}
    </Text>

    {field(newOfferTitle, setNewOfferTitle, t('offerTitle'))}

    <TextInput
      value={newOfferDescription}
      onChangeText={setNewOfferDescription}
      placeholder={t('offerDescription')}
      multiline
      textAlignVertical="top"
      style={styles.input}
    />

    {newOfferImage?.uri ? (
      <Image
        source={{uri: newOfferImage.uri}}
        style={styles.imagePreview}
        resizeMode="cover"
      />
    ) : null}

    {button(t('chooseOfferImage'), chooseOfferPhoto)}
    {button(editingOfferId ? t('saveOffer') : t('addOffer'), saveOffer, true, loading)}

    {editingOfferId
      ? button(
          language === 'en' ? 'Cancel edit' : 'एडिट रद्द करें',
          () => {
            setEditingOfferId('');
            setNewOfferTitle('');
            setNewOfferDescription('');
            setNewOfferImage(null);
          },
        )
      : null}

    {offers.map(offer => (
      <View style={styles.card} key={`admin-offer-${offer.id}`}>
        <Text style={styles.item}>{offer.title}</Text>

        {offer.image_url ? (
          <Image
            source={{uri: offer.image_url}}
            style={styles.offerImage}
            resizeMode="cover"
          />
        ) : null}

        {offer.description ? (
          <Text style={styles.muted}>{offer.description}</Text>
        ) : null}

        <Text style={styles.statusText}>
          {offer.is_active
            ? (language === 'en' ? 'Active' : 'चालू')
            : (language === 'en' ? 'Inactive' : 'बंद')}
        </Text>

        <View style={styles.actionRow}>
          {button(t('editOffer'), () => startEditOffer(offer))}
          {button(
            offer.is_active ? t('deactivateOffer') : t('activateOffer'),
            () => toggleOffer(offer),
          )}
        </View>
      </View>
    ))}

    <Text style={styles.title}>{t('productManagement')}</Text>
    <Text style={styles.editLabel}>{t('addProductTitle')}</Text>

    {field(newName, setNewName, t('productName'))}
    {field(newPrice, setNewPrice, t('price'), 'decimal-pad')}
    {field(newStock, setNewStock, t('stock'), 'number-pad')}

    {newImage?.uri ? (
      <Image
        source={{uri: newImage.uri}}
        style={styles.imagePreview}
        resizeMode="cover"
      />
    ) : null}

    {button(t('choosePhoto'), selectNewProductImage)}
    {button(t('addProduct'), addProduct, true, loading)}

    <Text style={styles.title}>{t('editPriceStock')}</Text>

    {data.products.map(product => {
      const draft = editingProducts[product.id] || {};

      return (
        <View style={styles.card} key={`product-${product.id}`}>
          <View style={styles.productAdminRow}>
            {product.image_url ? (
              <Image
                source={{uri: product.image_url}}
                style={styles.productImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.productImagePlaceholder}>
                <Text>📦</Text>
              </View>
            )}

            <View style={styles.productAdminInfo}>
              <Text style={styles.item}>{product.name}</Text>
              <Text style={styles.muted}>
                {money(product.price)} · {product.stock} {t('available')}
              </Text>
            </View>
          </View>

          <TextInput
            value={String(draft.price ?? product.price)}
            onChangeText={value =>
              setEditingProducts(previous => ({
                ...previous,
                [product.id]: {
                  ...previous[product.id],
                  price: value,
                },
              }))
            }
            placeholder={t('price')}
            keyboardType="decimal-pad"
            style={styles.input}
          />

          <TextInput
            value={String(draft.stock ?? product.stock)}
            onChangeText={value =>
              setEditingProducts(previous => ({
                ...previous,
                [product.id]: {
                  ...previous[product.id],
                  stock: value,
                },
              }))
            }
            placeholder={t('stock')}
            keyboardType="number-pad"
            style={styles.input}
          />

          {button(t('saveChanges'), () => saveProductPriceStock(product), true, loading)}

          {button(
            uploadingPhotoId === product.id ? t('wait') : t('replacePhoto'),
            () => replaceProductImage(product),
            false,
            Boolean(uploadingPhotoId) || loading,
          )}
        </View>
      );
    })}

    {button(t('logout'), logoutAdmin)}
  </ScrollView>
)}
</SafeAreaView>
);
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#1769D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    width: 142,
    height: 142,
    borderRadius: 71,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashHindi: {
    color: '#1769D2',
    fontSize: 25,
    fontWeight: 'bold',
  },
  splashEnglish: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: 'bold',
    marginTop: 14,
  },
  homeSafe: {
    backgroundColor: '#FFFFFF',
  },
  homeHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 5,
  },
  homeBrand: {
    color: '#111111',
    fontSize: 19,
    fontWeight: 'bold',
  },
  homeIconButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  profileIcon: {
    width: 25,
    height: 25,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  profileHead: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#111111',
    position: 'absolute',
    top: 1,
  },
  profileBody: {
    width: 20,
    height: 12,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    backgroundColor: '#111111',
  },
  homeNav: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#FFFFFF',
  },
  homeNavButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#E3E3E3',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  homeNavText: {
    color: '#111111',
    fontSize: 14,
    fontWeight: '600',
  },
  homeStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 9,
  },
  homeStatusBar: {
    width: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#1685E8',
    marginRight: 6,
  },
  homeStatusText: {
    color: '#111111',
    fontSize: 12,
    fontWeight: '600',
  },
  homeOrderTitle: {
    color: '#111111',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  serviceAreaText: {
    color: '#111111',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 7,
  },
  safe: {
    flex: 1,
    backgroundColor: '#f3f7fc',
  },

header: {
  backgroundColor: '#1769aa',
  minHeight: 112,
  paddingHorizontal: 10,
  paddingVertical: 9,
  justifyContent: 'center',
},
headerTopRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
},
headerBrandCenter: {
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  paddingHorizontal: 3,
},
 brand: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  sub: {
    color: '#e8f2fb',
    marginTop: 6,
    fontSize: 16,
    fontWeight: '500',
  },
  connection: {
    color: '#e8f2fb',
    marginTop: 9,
    fontSize: 13,
    fontWeight: '600',
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    backgroundColor: '#e7f1fb',
    paddingVertical: 5,
  },
  body: {
    padding: 15,
  },
  loading: {
    padding: 8,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#12466f',
    marginTop: 15,
    marginBottom: 8,
  },
  muted: {
    color: '#617487',
    marginBottom: 8,
  },
  errorText: {
    color: '#b42318',
    marginVertical: 6,
  },
  editLabel: {
    color: '#1769aa',
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 3,
  },
  homeTopActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
 cartHeaderButton: {
  flexDirection: 'row',
  alignItems: 'center',
   backgroundColor: 'transparent',
borderWidth: 0,
  borderRadius: 9,
  paddingHorizontal: 7,
  paddingVertical: 7,
  minWidth: 0,
},
cartIconShape: {
    width: 28,
    height: 25,
    marginRight: 8,
    justifyContent: 'center',
  },
  cartHandle: {
    position: 'absolute',
    width: 8,
    height: 3,
    backgroundColor: '#111111',
    top: 2,
    left: 0,
    transform: [{rotate: '15deg'}],
  },
  cartBasket: {
    position: 'absolute',
    width: 19,
    height: 12,
    borderWidth: 2,
    borderColor: '#111111',
    borderTopWidth: 1,
    top: 6,
    left: 6,
    transform: [{skewX: '-12deg'}],
  },
  cartWheelRow: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 13,
    left: 10,
    bottom: 0,
  },
  cartWheel: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#111111',
  },
  headerActionText: {
    color: '#12466f',
    fontWeight: 'bold',
    fontSize: 15,
  },
  cartBadge: {
    backgroundColor: '#e34b4b',
    borderRadius: 12,
    minWidth: 21,
    height: 21,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  cartBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  profileHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
borderWidth: 0,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  profileSymbol: {
    color: '#1769aa',
    fontSize: 18,
    marginRight: 8,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  productGridCard: {
    width: '31.8%',
    padding: 7,
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e3edf6',
  },
  productGridImage: {
    width: '100%',
    height: 90,
    borderRadius: 7,
    marginBottom: 6,
    backgroundColor: '#edf3f8',
  },
  productGridImagePlaceholder: {
    width: '100%',
    height: 90,
    borderRadius: 7,
    marginBottom: 6,
    backgroundColor: '#edf3f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productGridName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#111111',
    minHeight: 34,
  },
  productGridPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111111',
    marginTop: 4,
  },
  productGridStock: {
    fontSize: 11,
    color: '#111111',
    marginTop: 3,
  },
  productGridQty: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  cartItemCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e3edf6',
    padding: 12,
    marginVertical: 6,
  },
  cartItemDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartItemImage: {
    width: 65,
    height: 65,
    borderRadius: 8,
    marginRight: 10,
  },
  cartItemText: {
    flex: 1,
  },
  cartLineTotal: {
    color: '#1769aa',
    fontWeight: 'bold',
    marginTop: 4,
  },
  cartControls: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    flexWrap: 'wrap',
  },
  cartQtyButton: {
    width: 34,
    height: 34,
    borderRadius: 7,
    backgroundColor: '#e7f1fb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartQtyButtonText: {
    color: '#12466f',
    fontSize: 22,
    fontWeight: 'bold',
  },
  cartQtyNumber: {
    minWidth: 35,
    textAlign: 'center',
    color: '#20384f',
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeCartButton: {
    marginLeft: 12,
    padding: 8,
    backgroundColor: '#fff0f0',
    borderRadius: 7,
  },
  removeCartText: {
    color: '#b42318',
    fontWeight: 'bold',
  },
  dividerLine: {
    height: 1,
    backgroundColor: '#d4e1ed',
    marginVertical: 16,
  },
  alternateAddressToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleSquare: {
    width: 23,
    height: 23,
    borderWidth: 1,
    borderColor: '#8193a5',
    borderRadius: 5,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleSquareSelected: {
    backgroundColor: '#1769aa',
    borderColor: '#1769aa',
  },
  toggleTick: {
    color: '#fff',
    fontWeight: 'bold',
  },
  multilineInput: {
    minHeight: 75,
    textAlignVertical: 'top',
  },
  productImage: {
    width: 76,
    height: 76,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: '#edf3f8',
  },
  productImagePlaceholder: {
    width: 76,
    height: 76,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: '#edf3f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 10,
    marginVertical: 8,
    backgroundColor: '#edf3f8',
  },
  offerImage: {
    width: '100%',
    height: 145,
    borderRadius: 9,
    marginVertical: 6,
    backgroundColor: '#edf3f8',
  },
  verifiedText: {
    color: '#16803c',
    fontWeight: 'bold',
    marginVertical: 6,
  },
  productAdminRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productAdminInfo: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e3edf6',
  },
  item: {
    fontSize: 16,
    fontWeight: '600',
    color: '#20384f',
  },
  qty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  btn: {
    padding: 10,
    backgroundColor: '#e7f1fb',
    borderRadius: 8,
    margin: 3,
    alignItems: 'center',
  },
  primary: {
    backgroundColor: '#f28c28',
    padding: 14,
    marginTop: 12,
  },
  btnText: {
    fontWeight: 'bold',
    color: '#12466f',
  },
  primaryText: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d4e1ed',
    borderRadius: 8,
    padding: 12,
    marginVertical: 5,
    color: '#20384f',
  },
  total: {
    padding: 14,
    backgroundColor: '#e8f5ed',
    borderRadius: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#cde8d6',
  },
  card: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginVertical: 7,
    borderWidth: 1,
    borderColor: '#e3edf6',
  },
  statusText: {
    color: '#1769aa',
    fontWeight: 'bold',
    marginVertical: 5,
  },
  cancelOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
    zIndex: 20,
    elevation: 20,
  },
  cancelDialog: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  cancelReasonInput: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: '#cbd8e5',
    borderRadius: 8,
    padding: 10,
    marginVertical: 12,
    color: '#20384f',
    backgroundColor: '#fff',
  },
  historyBox: {
    backgroundColor: '#f3f7fc',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 5,
  },
  adminSummary: {
    backgroundColor: '#e8f5ed',
    padding: 14,
    borderRadius: 10,
    marginVertical: 8,
  },
  languageOption: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d4e1ed',
    borderRadius: 10,
    padding: 15,
    marginVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedLanguage: {
    borderColor: '#1769aa',
    backgroundColor: '#e7f1fb',
  },
  languageText: {
    color: '#20384f',
    fontSize: 17,
    fontWeight: '600',
  },
  languageMark: {
    color: '#229954',
    fontSize: 20,
    fontWeight: 'bold',
  },
  supportBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
  },
  supportTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#12466f',
    marginBottom: 10,
  },
  supportDetail: {
    color: '#617487',
    textAlign: 'center',
    marginTop: 8,
  },
}); 
