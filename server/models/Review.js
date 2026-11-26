import mongoose from "mongoose";

// Host response subdocument
const hostResponseSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  },
);

const reviewSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },

    guest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number",
      },
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
      validate: {
        validator: (value) => value.trim().length > 0,
        message: "Review comment cannot be empty",
      },
    },

    hostResponse: {
      type: hostResponseSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  },
);

// One review per booking per guest
reviewSchema.index(
  {
    booking: 1,
    guest: 1,
  },
  {
    unique: true,
  },
);

// Efficient listing review retrieval
reviewSchema.index({
  listing: 1,
  createdAt: -1,
});

// Efficient guest review retrieval
reviewSchema.index({
  guest: 1,
  createdAt: -1,
});

const Review = mongoose.model("Review", reviewSchema);

export default Review;
