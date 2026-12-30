import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { createOrder, updateOrder } from "@/lib/db/orders.server";
import { CheckoutError, checkPincode, priceCart, validateCustomer } from "@/lib/db/checkout.server";
import { createRazorpayOrder, isRazorpayConfigured, razorpayKeyId } from "@/lib/razorpay.server";
import { saveCustomerAddress } from "@/lib/db/customers.server";
import { getCurrentCustomer } from "@/lib/session.server";
import { tidyGift } from "@/lib/gift";

// Place an order. Body: { items: [{ slug, qty }], customer, payment: "online" }.
// Only signed-in customers can order (checkout shows Login / Sign up first);
// the order is linked to their account.
// For "online" the response also carries what the browser needs to open
// Razorpay Checkout; the order stays "awaiting_payment" until it's verified.
export async function POST(req) {
  if (!isDbConfigured()) {
    return NextResponse.json({ error: "Orders are not available right now. Please call the shop." }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const account = await getCurrentCustomer();
  if (!account) {
    return NextResponse.json({ error: "Order karne ke liye pehle login kariye.", needLogin: true }, { status: 401 });
  }

  // Cash on delivery is switched off: every order is paid online.
  if (body?.payment === "cod") {
    return NextResponse.json({ error: "Cash on delivery band hai. Kripya online pay kariye." }, { status: 400 });
  }
  const payment = "online";
  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Online payment abhi nahi chal raha. Kripya thodi der baad try kariye ya dukaan ko call kariye." },
      { status: 503 }
    );
  }

  const { customer, errors } = validateCustomer(body?.customer);
  if (!errors.pincode) {
    const bad = await checkPincode(customer.pincode);
    if (bad) errors.pincode = bad;
  }
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Please check your details.", fieldErrors: errors }, { status: 400 });
  }

  let priced;
  try {
    priced = await priceCart(body?.items, payment);
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }

  const addr = customer.house
    ? {
        house: customer.house,
        area: customer.area,
        landmark: customer.landmark || "",
        city: customer.city,
        altPhone: customer.altPhone || "",
        addressType: customer.addressType,
        workName: customer.workName || "",
      }
    : null;
  await saveCustomerAddress(account._id, { address: customer.address, pincode: customer.pincode, addr }).catch(() => {});

  const gift = tidyGift(body?.gift);
  const order = await createOrder({
    type: "retail",
    ...priced,
    customer,
    ...(gift ? { gift } : {}),
    customerId: account._id,
    payment,
    paymentStatus: "awaiting_payment",
    status: "Payment pending",
  });

  try {
    const rzp = await createRazorpayOrder({
      amount: order.total,
      receipt: order.id,
      notes: { orderId: order.id },
    });
    const saved = await updateOrder(order.id, { razorpayOrderId: rzp.id });
    return NextResponse.json(
      {
        order: saved,
        razorpay: {
          keyId: razorpayKeyId(),
          orderId: rzp.id,
          amount: rzp.amount,
          currency: rzp.currency,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Razorpay order creation failed", err);
    await updateOrder(order.id, { paymentStatus: "failed", paymentError: "Could not start payment" });
    return NextResponse.json(
      { error: "Couldn't start the online payment. Please try again." },
      { status: 502 }
    );
  }
}
