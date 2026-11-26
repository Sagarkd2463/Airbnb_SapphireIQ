import express from "express";

import {
  authenticateUser,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

import {
  createCheckoutSession,
  verifyCheckoutSession,
  refundBookingPayment,
  stripeWebhook,
} from "../controllers/paymentController.js";

const router = express.Router();
const webhookRouter = express.Router();

// Separate router for Stripe's raw webhook body.
webhookRouter.post(
  "/",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);

// Checkout - guest only
router.post(
  "/checkout/:bookingId",
  authenticateUser,
  authorizeRoles("guest"),
  createCheckoutSession,
);

// Verify checkout session
router.get("/verify/:sessionId", authenticateUser, verifyCheckoutSession);

// Refund - host/admin authorization is checked in the service.
router.post("/refund/:bookingId", authenticateUser, refundBookingPayment);

export { webhookRouter as stripeWebhookRouter };

export default router;
