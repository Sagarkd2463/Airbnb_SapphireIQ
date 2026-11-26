import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    // Property being booked
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },

    // User who made the booking
    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Booking start date
    checkIn: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          return value instanceof Date && !isNaN(value);
        },
        message: "Invalid check-in date",
      },
    },

    // Booking end date
    checkOut: {
      type: Date,
      required: true,
      validate: [
        {
          validator: function (value) {
            return value instanceof Date && !isNaN(value);
          },
          message: "Invalid check-out date",
        },
        {
          validator: function (value) {
            return value > this.checkIn;
          },
          message: "Check-out must be after check-in",
        },
      ],
    },

    // Total number of guests
    guests: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Guest count must be a whole number",
      },
    },

    // Total nights
    totalNights: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Total nights must be a whole number",
      },
    },

    // Total booking amount
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    // Booking currency
    currency: {
      type: String,
      required: true,
      lowercase: true,
      default: "inr",
      match: [/^[a-z]{3}$/, "Currency must be a valid 3-letter currency code"],
    },

    // Booking status
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "completed"],
      default: "pending",
      index: true,
    },

    // Payment status
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },

    // Cancellation information
    cancellation: {
      reason: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: "",
      },

      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },

      cancelledAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
);

// Calculate total nights automatically
bookingSchema.pre("validate", function () {
  if (
    this.checkIn instanceof Date &&
    !isNaN(this.checkIn) &&
    this.checkOut instanceof Date &&
    !isNaN(this.checkOut) &&
    this.checkOut > this.checkIn
  ) {
    const millisecondsPerDay = 24 * 60 * 60 * 1000;

    this.totalNights = Math.ceil(
      (this.checkOut - this.checkIn) / millisecondsPerDay,
    );
  }
});

// Listing booking availability queries
bookingSchema.index({
  listing: 1,
  status: 1,
  checkIn: 1,
  checkOut: 1,
});

// Guest booking history
bookingSchema.index({
  guest: 1,
  createdAt: -1,
});

// Host dashboard booking queries through listing
bookingSchema.index({
  listing: 1,
  createdAt: -1,
});

// Payment-related booking queries
bookingSchema.index({
  paymentStatus: 1,
  createdAt: -1,
});

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
