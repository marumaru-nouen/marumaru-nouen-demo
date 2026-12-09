/**
 * 〇〇農園 産直ストア - コアロジックスクリプト（cart.js）
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. 状態管理（ステート）
  const state = {
    basePrice: 4500,     // パターンA（初期値）
    shippingFee: 0,      // パターンA（初期値）
    quantity: 1,
    selectedRiceType: '白米（標準精米）',
    discount: 0,
    appliedCoupon: '',
    currentPattern: 'A'
  };

  // 2. DOM要素の取得
  const elements = {
    patternA: document.getElementById('pattern-a'), // ラジオボタン想定
    patternB: document.getElementById('pattern-b'), // ラジオボタン想定
    priceDisplay: document.getElementById('product-price-display'),
    riceTypeSelect: document.getElementById('rice-type'),
    quantityInput: document.getElementById('quantity'),
    addToCartBtn: document.getElementById('add-to-cart-btn'),
    // カートモーダル用
    couponInput: document.getElementById('coupon-code'),
    applyCouponBtn: document.getElementById('apply-coupon-btn'),
    subtotalDisplay: document.getElementById('cart-subtotal'),
    shippingDisplay: document.getElementById('cart-shipping'),
    discountDisplay: document.getElementById('cart-discount'),
    totalDisplay: document.getElementById('cart-total'),
    checkoutBtn: document.getElementById('checkout-btn'),
    // お届け先
    customerName: document.getElementById('customer-name'),
    customerPref: document.getElementById('customer-pref'),
    customerAddress: document.getElementById('customer-address'),
    customerEmail: document.getElementById('customer-email')
  };

  // 3. 価格パターン切替ロジック (A/Bテスト検証用)
  function updatePricePattern() {
    if (elements.patternB && elements.patternB.checked) {
      state.basePrice = 3500;
      state.shippingFee = 1200;
      state.currentPattern = 'B';
    } else {
      state.basePrice = 4500;
      state.shippingFee = 0;
      state.currentPattern = 'A';
    }
    renderPrice();
  }

  function renderPrice() {
    if (elements.priceDisplay) {
      const displayTotal = state.basePrice * state.quantity;
      elements.priceDisplay.textContent = `${displayTotal.toLocaleString()}円 (税込)`;
    }
    calculateCart();
  }

  // 4. カート計算 & クーポン適用ロジック
  function calculateCart() {
    const itemSubtotal = state.basePrice * state.quantity;
    let discountAmount = 0;

    // クーポン条件分岐
    if (state.appliedCoupon === 'KOME300') {
      discountAmount = 300;
    } else if (state.appliedCoupon === 'KOME10') {
      discountAmount = Math.floor(itemSubtotal * 0.10);
    }

    state.discount = discountAmount;
    const finalTotal = itemSubtotal + state.shippingFee - state.discount;

    // 画面表示への反映（要素が存在する場合のみ）
    if (elements.subtotalDisplay) elements.subtotalDisplay.textContent = `¥${itemSubtotal.toLocaleString()}`;
    if (elements.shippingDisplay) elements.shippingDisplay.textContent = state.shippingFee === 0 ? '無料' : `¥${state.shippingFee.toLocaleString()}`;
    if (elements.discountDisplay) elements.discountDisplay.textContent = `-¥${state.discount.toLocaleString()}`;
    if (elements.totalDisplay) elements.totalDisplay.textContent = `¥${finalTotal.toLocaleString()}`;
  }

  function applyCoupon() {
    const code = elements.couponInput ? elements.couponInput.value.trim() : '';
    if (code === 'KOME300' || code === 'KOME10') {
      state.appliedCoupon = code;
      alert(`クーポン「${code}」を適用しました。`);
    } else {
      state.appliedCoupon = '';
      alert('無効なクーポンコードです。');
    }
    calculateCart();
  }

  // 5. 注文データの確定＆セッション保存（thanks.htmlへの橋渡し）
  function submitOrder(e) {
    if (e) e.preventDefault();

    // 簡単なバリデーション
    if (!elements.customerName?.value || !elements.customerEmail?.value) {
      alert('お名前とメールアドレスを入力してください。');
      return;
    }

    const orderData = {
      orderId: 'ORD-' + Date.now(),
      riceType: elements.riceTypeSelect ? elements.riceTypeSelect.value : state.selectedRiceType,
      quantity: state.quantity,
      pattern: state.currentPattern,
      subtotal: state.basePrice * state.quantity,
      shippingFee: state.shippingFee,
      couponCode: state.appliedCoupon,
      discount: state.discount,
      totalPrice: (state.basePrice * state.quantity) + state.shippingFee - state.discount,
      customer: {
        name: elements.customerName.value,
        pref: elements.customerPref ? elements.customerPref.value : '東京都',
        address: elements.customerAddress ? elements.customerAddress.value : '',
        email: elements.customerEmail.value
      }
    };

    // セッションに保存
    sessionStorage.setItem('demoOrder', JSON.stringify(orderData));
    
    // サンクスページへ遷移
    window.location.href = 'thanks.html';
  }

  // 6. サンクスページ（thanks.html）での注文データ復元表示
  function initThanksPage() {
    const rawData = sessionStorage.getItem('demoOrder');
    if (!rawData) return;

    const order = JSON.parse(rawData);
    
    // thanks.html 内の明細表示エリアを書き換える
    const targetIds = {
      'summary-id': order.orderId,
      'summary-rice': order.riceType,
      'summary-qty': `${order.quantity}箱 (${order.quantity * 5}kg)`,
      'summary-subtotal': `¥${order.subtotal.toLocaleString()}`,
      'summary-shipping': order.shippingFee === 0 ? '無料' : `¥${order.shippingFee.toLocaleString()}`,
      'summary-discount': `-¥${order.discount.toLocaleString()}`,
      'summary-total': `¥${order.totalPrice.toLocaleString()}`,
      'summary-name': order.customer.name
    };

    Object.entries(targetIds).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    });
  }

  // 7. イベントリスナーの設定
  if (elements.patternA) elements.patternA.addEventListener('change', updatePricePattern);
  if (elements.patternB) elements.patternB.addEventListener('change', updatePricePattern);
  
  if (elements.quantityInput) {
    elements.quantityInput.addEventListener('input', (e) => {
      state.quantity = parseInt(e.target.value, 10) || 1;
      renderPrice();
    });
  }

  if (elements.applyCouponBtn) elements.applyCouponBtn.addEventListener('click', applyCoupon);
  if (elements.checkoutBtn) elements.checkoutBtn.addEventListener('click', submitOrder);

  // 8. ページの初期化（どちらの画面か判定）
  if (document.getElementById('summary-total')) {
    initThanksPage();
  } else {
    renderPrice();
  }
});
