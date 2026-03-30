const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  image: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  size: {
    type: String,
    default: null
  },
  color: {
    type: String,
    default: null
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  }
});

const shippingAddressSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true
  },
  addressLine1: {
    type: String,
    required: true
  },
  addressLine2: {
    type: String,
    default: ''
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  postalCode: {
    type: String,
    required: true
  },
  country: {
    type: String,
    required: true,
    default: 'US'
  },
  phone: {
    type: String,
    required: true
  }
});

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderItems: [orderItemSchema],
  shippingAddress: shippingAddressSchema,
  billingAddress: shippingAddressSchema,
  paymentInfo: {
    method: {
      type: String,
      enum: ['card', 'paypal', 'cod'],
      required: true
    },
    transactionId: {
      type: String,
      default: null
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    paidAt: {
      type: Date,
      default: null
    }
  },
  prices: {
    itemsPrice: {
      type: Number,
      required: true,
      default: 0
    },
    shippingPrice: {
      type: Number,
      required: true,
      default: 0
    },
    taxPrice: {
      type: Number,
      required: true,
      default: 0
    },
    discountPrice: {
      type: Number,
      default: 0
    },
    totalPrice: {
      type: Number,
      required: true,
      default: 0
    }
  },
  status: {
    type: String,
    enum: [
      'pending',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded'
    ],
    default: 'pending'
  },
  shippingInfo: {
    carrier: {
      type: String,
      default: null
    },
    trackingNumber: {
      type: String,
      default: null
    },
    shippedAt: {
      type: Date,
      default: null
    },
    deliveredAt: {
      type: Date,
      default: null
    }
  },
  notes: {
    customer: {
      type: String,
      default: ''
    },
    internal: {
      type: String,
      default: ''
    }
  },
  isDelivered: {
    type: Boolean,
    default: false
  },
  deliveredAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for faster queries
orderSchema.index({ user: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'paymentInfo.status': 1 });

// Pre-save middleware to calculate total price
orderSchema.pre('save', function(next) {
  if (this.isModified('orderItems') || this.isModified('prices')) {
    // Items price
    this.prices.itemsPrice = this.orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    // Calculate total
    this.prices.totalPrice = 
      this.prices.itemsPrice + 
      this.prices.shippingPrice + 
      this.prices.taxPrice - 
      this.prices.discountPrice;
  }
  next();
});

// Method to mark as delivered
orderSchema.methods.markDelivered = function() {
  this.isDelivered = true;
  this.deliveredAt = new Date();
  this.status = 'delivered';
  this.shippingInfo.deliveredAt = new Date();
  return this.save();
};

// Method to mark as paid
orderSchema.methods.markPaid = function(transactionId) {
  this.paymentInfo.status = 'completed';
  this.paymentInfo.paidAt = new Date();
  this.paymentInfo.transactionId = transactionId;
  return this.save();
};

module.exports = mongoose.model('Order', orderSchema);
