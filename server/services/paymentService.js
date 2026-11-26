import stripe from "../config/stripe.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import StripeEvent from "../models/Stripe.js";

import { createNotification } from "../utils/notification.js";
import { writeAudit } from "../utils/audit.js";
import { validateId } from "../utils/helper.js";

const getStripe = () => {
  if (!stripe) {
    const error = new Error("Stripe is not configured");
    error.statusCode = 503;
    throw error;
  }

  return stripe;
};

const getClientUrl = () => {
  return (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")[0]
    .trim()
    .replace(/\/$/, "");
};

const getCurrency = (booking) => {
  return (
    booking.currency ||
    process.env.STRIPE_CURRENCY ||
    "inr"
  ).toLowerCase();
};

const toMinorUnits = (amount) => {
  return Math.round(Number(amount) * 100);
};

export const createCheckoutSessionService = async ({ bookingId, user }) => {
  const stripeClient = getStripe();

  const booking = await Booking.findById(bookingId).populate(
    "listing",
    "title host",
  );

  if (!booking) {
    throw Error("Booking not found");
  }

  if (!booking.guest.equals(user._id)) {
    throw Error("You cannot pay for this booking", 403);
  }

  if (!booking.listing) {
    throw Error("Associated listing not found");
  }

  if (booking.status !== "confirmed") {
    throw Error("Only confirmed bookings can be paid");
  }

  if (booking.paymentStatus === "paid") {
    throw Error("Booking is already paid", 409);
  }

  if (!Number.isFinite(booking.totalPrice) || booking.totalPrice <= 0) {
    throw Error("Invalid booking amount");
  }

  const currency = getCurrency(booking);
  const amountInMinorUnits = toMinorUnits(booking.totalPrice);

  if (!Number.isSafeInteger(amountInMinorUnits) || amountInMinorUnits <= 0) {
    throw Error("Invalid payment amount");
  }

  let payment = await Payment.findOne({
    booking: booking._id,
  });

  if (payment?.status === "paid") {
    throw Error("Payment already completed", 409);
  }

  // Reuse an existing open checkout session.
  if (payment?.stripeCheckoutSessionId) {
    try {
      const oldSession = await stripeClient.checkout.sessions.retrieve(
        payment.stripeCheckoutSessionId,
      );

      if (oldSession.status === "open" && oldSession.url) {
        return {
          checkoutUrl: oldSession.url,
          sessionId: oldSession.id,
        };
      }
    } catch {
      // If the previous session cannot be retrieved,
      // create a new checkout session.
    }
  }

  // Create or update the payment record.
  payment = await Payment.findOneAndUpdate(
    { booking: booking._id },
    {
      $set: {
        guest: user._id,
        amount: booking.totalPrice,
        currency,
        status: "pending",
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
      runValidators: true,
    },
  );

  const clientUrl = getClientUrl();

  const session = await stripeClient.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],

    line_items: [
      {
        quantity: 1,
        price_data: {
          currency,
          unit_amount: amountInMinorUnits,
          product_data: {
            name: `Booking: ${booking.listing.title}`,
            description: `Booking reference ${booking._id}`,
          },
        },
      },
    ],

    metadata: {
      bookingId: String(booking._id),
      guestId: String(user._id),
      paymentId: String(payment._id),
    },

    success_url:
      `${clientUrl}/payment/success` + "?session_id={CHECKOUT_SESSION_ID}",

    cancel_url: `${clientUrl}/payment/cancel` + `?booking_id=${booking._id}`,
  });

  payment.stripeCheckoutSessionId = session.id;
  await payment.save();

  return {
    checkoutUrl: session.url,
    sessionId: session.id,
  };
};

export const applyPaidSessionService = async (session) => {
  const { bookingId, guestId, paymentId } = session.metadata || {};

  if (
    !validateId(bookingId) ||
    !validateId(guestId) ||
    !validateId(paymentId)
  ) {
    throw new Error("Invalid Stripe session metadata");
  }

  const payment = await Payment.findById(paymentId);

  const booking = await Booking.findById(bookingId).populate(
    "listing",
    "host title",
  );

  if (!payment || !booking) {
    throw new Error("Payment or booking not found");
  }

  if (
    !payment.guest.equals(guestId) ||
    !booking.guest.equals(guestId) ||
    !payment.booking.equals(booking._id)
  ) {
    throw new Error("Stripe session ownership mismatch");
  }

  if (
    payment.stripeCheckoutSessionId &&
    payment.stripeCheckoutSessionId !== session.id
  ) {
    throw new Error("Stripe checkout session mismatch");
  }

  const expectedAmount = toMinorUnits(payment.amount);

  if (
    session.currency !== payment.currency ||
    session.amount_total !== expectedAmount
  ) {
    throw new Error("Stripe amount/currency mismatch");
  }

  if (session.payment_status !== "paid") {
    throw new Error("Stripe session payment is not complete");
  }

  // Idempotency: do not repeat notifications or updates.
  if (payment.status === "paid") {
    return payment;
  }

  if (booking.paymentStatus === "refunded") {
    throw new Error("Booking has already been refunded");
  }

  payment.status = "paid";

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;

  if (paymentIntentId) {
    payment.stripePaymentIntentId = paymentIntentId;
  }

  await payment.save();

  booking.paymentStatus = "paid";
  await booking.save();

  // Notify guest.
  await createNotification({
    user: booking.guest,
    title: "Payment successful",
    message: `Your payment for ${booking.listing?.title || "your booking"} was successful.`,
    type: "payment",
    relatedId: booking._id,
  });

  // Notify host, if the listing still has a host.
  if (booking.listing?.host) {
    await createNotification({
      user: booking.listing.host,
      title: "Guest payment received",
      message: `A guest paid for ${booking.listing.title}.`,
      type: "payment",
      relatedId: booking._id,
    });
  }

  return payment;
};

export const verifyCheckoutSessionService = async ({ sessionId, userId }) => {
  const stripeClient = getStripe();

  const session = await stripeClient.checkout.sessions.retrieve(sessionId);

  if (session.metadata?.guestId !== String(userId)) {
    throw Error("This checkout session does not belong to you");
  }

  if (session.payment_status === "paid") {
    await applyPaidSessionService(session);
  }

  return {
    paymentStatus: session.payment_status,
    sessionStatus: session.status,
  };
};

export const stripeWebhookService = async ({ rawBody, signature }) => {
  const stripeClient = getStripe();

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    throw Error("Stripe webhook is not configured");
  }

  let event;

  try {
    event = stripeClient.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    throw Error(`Webhook signature error: ${error.message}`);
  }

  // Save event ID first to prevent duplicate processing.
  try {
    await StripeEvent.create({
      eventId: event.id,
      type: event.type,
    });
  } catch (error) {
    if (error.code === 11000) {
      return {
        received: true,
        duplicate: true,
      };
    }

    throw error;
  }

  try {
    if (
      [
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
      ].includes(event.type)
    ) {
      const session = event.data.object;

      if (session.payment_status === "paid") {
        await applyPaidSessionService(session);
      }
    }

    // Handle failed asynchronous payment.
    else if (event.type === "checkout.session.async_payment_failed") {
      const session = event.data.object;

      const payment = await Payment.findOne({
        stripeCheckoutSessionId: session.id,
      });

      if (payment && payment.status !== "paid") {
        payment.status = "failed";
        await payment.save();

        await Booking.findByIdAndUpdate(payment.booking, {
          paymentStatus: "failed",
        });
      }
    }

    // Handle successful full refunds.
    else if (event.type === "charge.refunded") {
      const charge = event.data.object;

      if (charge.payment_intent && charge.amount_refunded >= charge.amount) {
        const payment = await Payment.findOne({
          stripePaymentIntentId: String(charge.payment_intent),
        });

        if (payment) {
          payment.status = "refunded";
          payment.refundedAt = new Date();
          await payment.save();

          await Booking.findByIdAndUpdate(payment.booking, {
            paymentStatus: "refunded",
            status: "cancelled",
          });
        }
      }
    }

    return {
      received: true,
      duplicate: false,
    };
  } catch (error) {
    // Remove the event record so Stripe can retry it.
    await StripeEvent.deleteOne({
      eventId: event.id,
    }).catch(() => {});

    throw error;
  }
};

export const refundBookingPaymentService = async ({ bookingId, user, req }) => {
  const stripeClient = getStripe();

  const booking = await Booking.findById(bookingId).populate(
    "listing",
    "host title",
  );

  if (!booking) {
    throw Error("Booking not found");
  }

  if (!booking.listing) {
    throw Error("Associated listing not found");
  }

  const isHost = booking.listing.host && booking.listing.host.equals(user._id);

  const isAdmin = user.role === "admin";

  if (!isHost && !isAdmin) {
    throw Error("Not authorized to refund this booking");
  }

  const payment = await Payment.findOne({
    booking: booking._id,
  });

  if (!payment || payment.status !== "paid" || !payment.stripePaymentIntentId) {
    throw Error("No refundable payment found");
  }

  const refund = await stripeClient.refunds.create(
    {
      payment_intent: payment.stripePaymentIntentId,
    },
    {
      idempotencyKey: `booking-refund-${booking._id}`,
    },
  );

  // Only mark as refunded after Stripe confirms success.
  // Pending refunds are finalized by the webhook.
  if (refund.status === "succeeded") {
    payment.status = "refunded";
    payment.refundedAt = new Date();
    await payment.save();

    booking.paymentStatus = "refunded";
    booking.status = "cancelled";
    await booking.save();

    await createNotification({
      user: booking.guest,
      title: "Booking refunded",
      message: `Your payment for ${booking.listing.title} has been refunded.`,
      type: "payment",
      relatedId: booking._id,
    });
  }

  await writeAudit({
    auditor: user,
    action: "payment.refund",
    targetType: "Booking",
    targetId: booking._id,
    details: {
      stripeRefundId: refund.id,
      refundStatus: refund.status,
    },
    req,
  });

  return {
    refundId: refund.id,
    status: refund.status,
  };
};
