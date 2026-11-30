import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  role: { type: String, default: 'user' },
  salt: { type: String, required: true },
  passwordHash: { type: String, required: true },
  status: { type: String, default: 'active', enum: ['active', 'suspended', 'pending'] },
  createdAt: { type: String, required: true },
  accessUpdatedAt: { type: String },
});

const User = mongoose.model('User', userSchema);

export default User;
