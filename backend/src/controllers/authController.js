import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { signToken } from '../utils/token.js';

const session = (user) => ({ token: signToken(user), user: user.toPublic() });

export async function signup(req, res) {
  const { username, email, password } = req.valid.body;
  try {
    const user = await User.create({
      username,
      email,
      passwordHash: await User.hashPassword(password),
    });
    res.status(201).json(session(user));
  } catch (err) {
    // 11000 is MongoDB's duplicate-key error. Relying on the unique index is
    // safe even when two people sign up with the same name at the same moment.
    if (err.code !== 11000) throw err;
    const field = err.keyPattern?.email ? 'email' : 'username';
    const message =
      field === 'email' ? 'An account with this email already exists' : 'This username is taken';
    throw new HttpError(409, message, { [field]: message });
  }
}

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // One message for both cases, so nobody can probe which emails are registered.
  if (!user || !(await user.verifyPassword(password))) {
    throw new HttpError(401, 'Incorrect email or password');
  }
  res.json(session(user));
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, 'This account no longer exists');
  res.json({ user: user.toPublic() });
}
