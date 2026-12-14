const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, index: true },
  excerpt: { type: String, required: true, maxlength: 300 },
  content: { type: String, required: true, maxlength: 50000 },
  coverImageUrl: { type: String, default: '' },
  coverImageAlt: { type: String, default: '' },
  tags: { type: [String], default: [] },
  seoTitle: { type: String, default: '', maxlength: 70 },
  seoDescription: { type: String, default: '', maxlength: 160 },
  status: { type: String, enum: ['draft', 'scheduled', 'published'], default: 'draft', index: true },
  publishAt: { type: String, default: null },
  publishedAt: { type: String, default: null },
  authorId: { type: String, default: '' },
  authorName: { type: String, default: '' },
  createdAt: { type: Date, required: true, default: Date.now, index: true },
  updatedAt: { type: Date, required: true, default: Date.now }
}, {
  timestamps: true
});

postSchema.index({ status: 1, publishAt: 1 });

const Post = mongoose.models.Post || mongoose.model('Post', postSchema);
module.exports = Post;
