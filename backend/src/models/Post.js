import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// The username is stored beside the user id, so the feed never needs a second
// query (or a join) to show who posted, liked or commented.
const personFields = {
  user: { type: ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
};

const likeSchema = new mongoose.Schema(personFields, { _id: false });

const commentSchema = new mongoose.Schema({
  ...personFields,
  text: { type: String, required: true, trim: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
});

const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    author: { type: new mongoose.Schema(personFields, { _id: false }), required: true },
    text: { type: String, trim: true, maxlength: 1000, default: '' },
    image: { type: imageSchema, default: undefined },
    likes: { type: [likeSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
    // Kept in step with the arrays above by atomic updates, so that sorting
    // by popularity can use an index.
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

postSchema.pre('validate', function requireContent() {
  if (!this.text && !this.image) this.invalidate('text', 'Add some text or an image');
});

// One index per feed order. _id breaks ties and is already in time order.
postSchema.index({ likesCount: -1, _id: -1 });
postSchema.index({ commentsCount: -1, _id: -1 });
postSchema.index({ 'author.user': 1, _id: -1 });

export const Post = mongoose.model('Post', postSchema);
