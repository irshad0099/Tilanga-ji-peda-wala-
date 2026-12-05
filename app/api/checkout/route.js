import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { createOrder, updateOrder } from "@/lib/db/orders.server";
import { CheckoutError, priceCart, validateCustomer } from "@/lib/db/checkout.server";
import { createRazorpayOrder, isRazorpayConfigured, razorpayKeyId } from "@/lib/razorpay.server";
import {
  AccountError,
  authenticate,
  checkPassword,
  createCustomer,
  ensureAccountIndexes,
  findCustomerByPhone,
  saveCustomerAddress,
} from "@/lib/db/customers.server";
import { getCurrentCustomer, startSession } from "@/lib/session.server";

const fieldError = (field, message) =>
  NextResponse.json({ error: message, fieldErrors: { [field]: message } }, { status: 400 });

// Place an order. Body: { items: [{ slug, qty }], customer, payment: "online" | "cod", password? }.
// Every order belongs to a customer account: a signed-in customer's own, or
// one made here from the checkout mobile number + the password they chose
// (an existing number must give its password). The browser is signed in after.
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

  const payment = body?.payment === "cod" ? "cod" : "online";
  if (payment === "online" && !isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Online payment isn't available right now. Please choose Cash on Delivery." },
      { status: 503 }
    );
  }

  const { customer, errors } = validateCustomer(body?.customer);
  if (Object.keys(errors).length) {
    return NextResponse.json({ error: "Please check your details.", fieldErrors: errors }, { status: 400 });
  }

  let priced;
  try {
    priced = await priceCart(body?.items);
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }

  let account = await getCurrentCustomer();
  if (!account) {
    const password = typeof body?.password === "string" ? body.password : "";
    try {
      await ensureAccountIndexes();
      if (await findCustomerByPhone(customer.phone)) {
        if (!password) return fieldError("password", "Is number se account pehle se bana hai. Apna password daaliye.");
        account = await authenticate(customer.phone, password);
      } else {
        const pwError = checkPassword(password);
        if (pwError) return fieldError("password", pwError);
        account = await createCustomer({ name: customer.name, phone: customer.phone, password });
      }
    } catch (err) {
      if (err instanceof AccountError) return fieldError(err.field === "phone" ? "phone" : "password", err.message);
      throw err;
    }
    await startSession(account._id);
  }
  await saveCustomerAddress(account._id, { address: customer.address, pincode: customer.pincode }).catch(() => {});

  const order = await createOrder({
    type: "retail",
    ...priced,
    customer,
    customerId: account._id,
    payment,
    paymentStatus: payment === "cod" ? "cod" : "awaiting_payment",
    status: payment === "cod" ? "Placed" : "Payment pending",
  });

  if (payment === "cod") return NextResponse.json({ order }, { status: 201 });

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
      { error: "Couldn't start the online payment. Please try again, or choose Cash on Delivery." },
      { status: 502 }
    );
  }
}
