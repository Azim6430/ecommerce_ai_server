const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a product name'],
    trim: true,
    maxlength: [100, 'Product name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please provide a product description'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  brand: {
    type: String,
    required: [true, 'Please provide a brand name'],
    trim: true
  },
  price: {
    type: Number,
    required: [true, 'Please provide a price'],
    min: [0, 'Price cannot be negative']
  },
  comparePrice: {
    type: Number,
    min: [0, 'Compare price cannot be negative'],
    default: null
  },
  images: [{
    type: String,
    required: true
  }],
  category: {
    type: String,
    required: [true, 'Please provide a category'],
    enum: [
      'electronics',
      'clothing',
      'shoes',
      'accessories',
      'home',
      'sports',
      'beauty',
      'books',
      'toys',
      'other'
    ]
  },
  subcategory: {
    type: String,
    trim: true
  },
  sizes: [{
    type: String,
    trim: true
  }],
  colors: [{
    name: String,
    hex: String
  }],
  inventory: [{
    size: String,
    color: String,
    quantity: {
      type: Number,
      default: 0,
      min: 0
    },
    sku: String
  }],
  tags: [{
    type: String,
    trim: true
  }],
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  reviews: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    comment: {
      type: String,
      maxlength: 1000
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isNewArrival: {
    type: Boolean,
    default: false
  },
  isOnSale: {
    type: Boolean,
    default: false
  },
  salePercentage: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  weight: {
    type: Number,
    default: 0
  },
  dimensions: {
    length: Number,
    width: Number,
    height: Number
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for discount calculation
productSchema.virtual('discountPrice').get(function() {
  if (this.isOnSale && this.salePercentage > 0) {
    return Math.round(this.price * (1 - this.salePercentage / 100) * 100) / 100;
  }
  return this.price;
});

// Virtual for total inventory quantity
productSchema.virtual('totalInventory').get(function() {
  return this.inventory.reduce((sum, item) => sum + item.quantity, 0);
});

// Indexes for faster queries
productSchema.index({ name: 'text', description: 'text', brand: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ isActive: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isNewArrival: 1 });
productSchema.index({ isOnSale: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ 'rating.average': -1 });

// Pre-save middleware to update sale status
productSchema.pre('save', function(next) {
  if (this.isOnSale && this.salePercentage > 0) {
    this.comparePrice = this.price;
  }
  next();
});

module.exports = mongoose.model('Product', productSchema);
