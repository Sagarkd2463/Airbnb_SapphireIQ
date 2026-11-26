import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  // Do not crash non-payment development environments; payment routes return
  // a clear configuration error until the secret is supplied.
}

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export default stripe;
