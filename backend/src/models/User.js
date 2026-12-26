import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, minlength: 3, maxlength: 20 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select: false keeps the hash out of every query unless it is asked for by name.
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

// Case-insensitive uniqueness, so "Asha" and "asha" cannot both exist.
userSchema.index({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

userSchema.statics.hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return { id: this._id.toString(), username: this.username, email: this.email };
};

export const User = mongoose.model('User', userSchema);
