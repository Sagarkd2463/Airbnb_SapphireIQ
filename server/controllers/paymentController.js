import {
  createCheckoutSessionService,
  verifyCheckoutSessionService,
  stripeWebhookService,
  refundBookingPaymentService,
} from "../services/paymentService.js";
import { validateId } from "../utils/helper.js";

export const createCheckoutSession = async (req, res) => {
  const { bookingId } = req.params;

  if (!validateId(bookingId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  const result = await createCheckoutSessionService({
    bookingId,
    user: req.user,
  });

  return res.status(201).json({
    success: true,
    message: "Checkout session created successfully",
    data: result,
  });
};

export const verifyCheckoutSession = async (req, res) => {
  const { sessionId } = req.params;

  if (typeof sessionId !== "string" || !sessionId.startsWith("cs_")) {
    return res.status(400).json({
      success: false,
      message: "Invalid Stripe checkout session ID",
    });
  }

  const result = await verifyCheckoutSessionService({
    sessionId,
    userId: req.user._id,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
};

export const stripeWebhook = async (req, res) => {
  const result = await stripeWebhookService({
    rawBody: req.body,
    signature: req.headers["stripe-signature"],
  });

  return res.status(200).json(result);
};

export const refundBookingPayment = async (req, res) => {
  const { bookingId } = req.params;

  if (!validateId(bookingId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  const result = await refundBookingPaymentService({
    bookingId,
    user: req.user,
    req,
  });

  return res.status(200).json({
    success: true,
    message:
      result.status === "succeeded"
        ? "Refund completed successfully"
        : "Refund request submitted to Stripe",
    data: result,
  });
};
