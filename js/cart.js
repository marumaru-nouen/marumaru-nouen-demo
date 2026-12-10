// ==========================================================================
// 【お米ストア最終章】Supabase（PostgreSQL）直結型 ショッピングカート制御スクリプト
// ==========================================================================
const SUPABASE_URL = "https://xahvxrwytzrazhhthimn.supabase.co";
const SUPABASE_KEY = "sb_publishable_hisM9FcAh6ZwI-2kJBg_Lw_3VPyIA_U";

// A/Bテスト用価格パターン管理 (初期値はパターンA: 4500円)
let currentPattern = 'A';
let currentPrice = 4500;
let currentShipping = 0;
let currentDiscount = 0;
let appliedCoupon = null;

// カート内の商品状態
let cart = {
  riceType: "白米（標準精米）",
  quantity: 1
};

// 画面が読み込まれたらすべてのボタンの命を吹き込みます
document.addEventListener("DOMContentLoaded", () => {
  initPricePattern();
  initCartEvents();
});

// 1. A/Bテストの価格切り替え制御
function initPricePattern() {
  const radioA = document.getElementById("pattern-a");
  const radioB = document.getElementById("pattern-b");
  const priceDisplay = document.getElementById("product-price-display");
  const priceSubtext = document.getElementById("product-price-subtext");

  if (!radioA || !radioB) return;

  const updateDisplay = () => {
    if (radioA.checked) {
      currentPattern = 'A';
      currentPrice = 4500;
      currentShipping = 0;
      priceDisplay.textContent = "4,500円 (税込)";
      priceSubtext.textContent = "※東京·神奈川への配送料無料（送料込み価格）";
    } else {
      currentPattern = 'B';
      currentPrice = 3500;
      currentShipping = 1200;
      priceDisplay.textContent = "3,500円 (税込)";
      priceSubtext.textContent = "※配送料 別途1,200円（東京都·神奈川県一律）";
    }
    updateCartTotals();
  };

  radioA.addEventListener("change", updateDisplay);
  radioB.addEventListener("change", updateDisplay);
}

// 2. カートモーダルの開閉と数量変更イベント
function initCartEvents() {
  const addCartBtn = document.getElementById("add-to-cart-btn");
  const headerCartBtn = document.getElementById("header-cart-btn");
  const cartModal = document.getElementById("cart-modal");
  const closeBtn = document.querySelector(".close-btn");
  const applyCouponBtn = document.getElementById("apply-coupon-btn");
  const checkoutBtn = document.getElementById("checkout-btn");

  // カートに入れる
  if (addCartBtn) {
    addCartBtn.addEventListener("click", () => {
      cart.riceType = document.getElementById("rice-type").value;
      cart.quantity = parseInt(document.getElementById("quantity").value, 10) || 1;
      updateCartTotals();
      if (cartModal) cartModal.style.display = "flex";
    });
  }

  // ヘッダーのカートボタン
  if (headerCartBtn) {
    headerCartBtn.addEventListener("click", () => {
      if (cartModal) cartModal.style.display = "flex";
    });
  }

  // 閉じるボタン
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      if (cartModal) cartModal.style.display = "none";
    });
  }

  // モーダルの外側クリックで閉じる
  if (cartModal) {
    cartModal.addEventListener("click", (e) => {
      if (e.target === cartModal) cartModal.style.display = "none";
    });
  }

  // クーポン適用
  if (applyCouponBtn) {
    applyCouponBtn.addEventListener("click", () => {
      const codeInput = document.getElementById("coupon-code").value.trim();
      if (codeInput === "KOME300") {
        appliedCoupon = "KOME300";
        currentDiscount = 300;
        alert("🎁 LINE登録クーポン（300円引き）が適用されました！");
      } else if (codeInput === "") {
        alert("クーポンコードを入力してください。");
      } else {
        alert("無効なクーポンコードです。");
      }
      updateCartTotals();
    });
  }

  // 注文確定ボタン（ここからSupabaseへ送信！）
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", handleCheckout);
  }
}

// 3. 金額の再計算とバッジ更新
function updateCartTotals() {
  const cartRiceType = document.getElementById("cart-rice-type");
  const cartSubtotal = document.getElementById("cart-subtotal");
  const summarySubtotal = document.getElementById("cart-summary-subtotal");
  const cartShipping = document.getElementById("cart-shipping");
  const discountRow = document.getElementById("discount-row");
  const cartDiscount = document.getElementById("cart-discount");
  const cartTotal = document.getElementById("cart-total");
  const badge = document.querySelector(".cart-badge");

  if (cartRiceType) cartRiceType.textContent = cart.riceType;
  if (badge) badge.textContent = cart.quantity;

  const itemTotal = currentPrice * cart.quantity;
  if (cartSubtotal) cartSubtotal.textContent = itemTotal.toLocaleString() + "円";
  if (summarySubtotal) summarySubtotal.textContent = itemTotal.toLocaleString() + "円";

  if (cartShipping) {
    cartShipping.textContent = currentShipping === 0 ? "無料（0円）" : currentShipping.toLocaleString() + "円";
  }

  if (discountRow && cartDiscount) {
    if (currentDiscount > 0) {
      discountRow.style.display = "block";
      cartDiscount.textContent = "-" + currentDiscount.toLocaleString() + "円";
    } else {
      discountRow.style.display = "none";
    }
  }

  const finalTotal = itemTotal + currentShipping - currentDiscount;
  if (cartTotal) cartTotal.textContent = finalTotal.toLocaleString() + "円";
}

// 4. 【本番実装】Supabaseへ注文データを安全に保存するコア関数
async function handleCheckout() {
  const name = document.getElementById("customer-name").value.trim();
  const pref = document.getElementById("customer-pref").value;
  const address = document.getElementById("customer-address").value.trim();
  const email = document.getElementById("customer-email").value.trim();

  // 簡単な入力チェック
  if (!name || !address || !email) {
    alert("お名前、お届け先住所、メールアドレスをすべてご入力ください。");
    return;
  }

  // 画面のボタンを連打防止で無効化します
  const checkoutBtn = document.getElementById("checkout-btn");
  checkoutBtn.disabled = true;
  checkoutBtn.textContent = "注文処理中...";

  // 注文データオブジェクトの組み立て
  const orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000);
  const itemTotal = currentPrice * cart.quantity;
  const finalTotal = itemTotal + currentShipping - currentDiscount;

  const orderData = {
    order_id: orderId,
    rice_type: cart.riceType,
    quantity: cart.quantity,
    pattern: currentPattern,
    subtotal: itemTotal,
    shipping_fee: currentShipping,
    coupon_code: appliedCoupon,
    discount: currentDiscount,
    total_price: finalTotal,
    customer_name: name,
    customer_pref: pref,
    customer_address: address,
    customer_email: email
  };

  try {
    // 💡 Fetch APIを使って、サーバーなしで直接SupabaseのPostgreSQLへ高速保存（インサート）します
    const response = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(orderData)
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`データベース保存エラー: ${errText}`);
    }

    // 祝·保存成功！
    alert(`🎉 ご注文ありがとうございます！\n\n注文を確定しました。\n【注文ID: ${orderId}】\n\nデータはクラウド上のPostgreSQLへ安全に保存されました！`);
    
    // 入力欄をクリアしてモーダルを閉じます
    document.getElementById("cart-modal").style.display = "none";
    document.getElementById("customer-name").value = "";
    document.getElementById("customer-address").value = "";
    document.getElementById("customer-email").value = "";
    document.getElementById("coupon-code").value = "";
    appliedCoupon = null;
    currentDiscount = 0;
    updateCartTotals();

  } catch (error) {
    console.error(error);
    alert(`⚠️ 注文の送信中にエラーが発生しました。\n詳細: ${error.message}`);
  } finally {
    checkoutBtn.disabled = false;
    checkoutBtn.textContent = "注文を確定する（デモ決済）";
  }
}
