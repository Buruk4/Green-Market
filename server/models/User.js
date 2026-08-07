const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  telegramId: {
    type: Number,
    required: true,
    unique: true,
    index: true,
  },
  username: String,
  firstName: String,
  photoUrl: String,
  pickupAddress: {
    type: String,
    default: '',
  },
  pickupPhone: {
    type: String,
    default: '',
  },
  wishlist: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
  }],
  points: {
    type: Number,
    default: 0,
  },
  pushNotifications: {
    type: Boolean,
    default: true,
  },
  consentGivenAt: Date,
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('User', userSchema);
