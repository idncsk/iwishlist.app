const { z } = require('zod');

// Auth validation schemas
const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const signinSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

// Wishlist validation schemas
const dateRegex = /^\d{4}-\d{2}-\d{2}$/

const createWishlistSchema = z.object({
  name: z.string().min(1, 'Wishlist name is required').max(64, 'Name too long'),
  description: z.string().max(256, 'Description too long').optional(),
  occasion: z.enum(['birthday', 'wedding', 'baby', 'christmas', 'other']).optional(),
  accessLevel: z.enum(['public', 'protected', 'private']).default('public'),
  password: z.string().optional(),
  expiresAt: z.string().regex(dateRegex, 'Invalid date (use YYYY-MM-DD)').optional(),
  items: z.array(z.object({
    title: z.string().min(1, 'Item title is required').max(128, 'Title too long'),
    description: z.string().max(2048, 'Description too long').optional(),
    priority: z.enum(['MUST_HAVE', 'NICE_TO_HAVE', 'IF_YOU_INSIST']).optional(),
    type: z.enum(['BOOK', 'TRIP', 'CLOTHING', 'ELECTRONICS', 'EXPERIENCE', 'OTHER']).optional(),
    link: z.string().url('Invalid URL').optional().or(z.literal('')),
  })).min(1, 'At least one item is required').max(50, 'Too many items'),
});

const updateWishlistSchema = z.object({
  name: z.string().min(1, 'Wishlist name is required').max(64, 'Name too long').optional(),
  description: z.string().max(256, 'Description too long').optional(),
  occasion: z.enum(['birthday', 'wedding', 'baby', 'christmas', 'other']).optional(),
  accessLevel: z.enum(['public', 'protected', 'private']).optional(),
  password: z.string().optional(),
  expiresAt: z.string().regex(dateRegex, 'Invalid date (use YYYY-MM-DD)').optional(),
  status: z.enum(['active', 'fulfilled', 'canceled']).optional(),
});

// Item validation schemas
const createItemSchema = z.object({
  title: z.string().min(1, 'Item title is required').max(128, 'Title too long'),
  description: z.string().max(2048, 'Description too long').optional(),
  priority: z.enum(['MUST_HAVE', 'NICE_TO_HAVE', 'IF_YOU_INSIST']).optional(),
  type: z.enum(['BOOK', 'TRIP', 'CLOTHING', 'ELECTRONICS', 'EXPERIENCE', 'OTHER']).optional(),
  link: z.string().url('Invalid URL').optional().or(z.literal('')),
});

const updateItemSchema = z.object({
  title: z.string().min(1, 'Item title is required').max(128, 'Title too long').optional(),
  description: z.string().max(2048, 'Description too long').optional(),
  priority: z.enum(['MUST_HAVE', 'NICE_TO_HAVE', 'IF_YOU_INSIST']).optional(),
  type: z.enum(['BOOK', 'TRIP', 'CLOTHING', 'ELECTRONICS', 'EXPERIENCE', 'OTHER']).optional(),
  link: z.string().url('Invalid URL').optional().or(z.literal('')),
});

const claimItemSchema = z.object({
  itemId: z.string().min(1, 'Item ID is required'),
  claimerEmail: z.string().email('Valid email is required').optional(),
  claimerName: z.string().min(1, 'Name is required').max(100, 'Name too long').optional(),
});

// Utility function to validate request body
function validateBody(schema) {
  return (req, res, next) => {
    try {
      const result = schema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({
          error: 'Validation error',
          details: result.error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message
          }))
        });
      }
      req.validatedBody = result.data;
      next();
    } catch (error) {
      console.error('Validation error:', error);
      res.status(500).json({ error: 'Internal validation error' });
    }
  };
}

module.exports = {
  signupSchema,
  signinSchema,
  createWishlistSchema,
  updateWishlistSchema,
  createItemSchema,
  updateItemSchema,
  claimItemSchema,
  validateBody
};
