const express = require('express');
const router = express.Router();
const { prisma } = require('../lib/prisma');
const { hashPassword } = require('../lib/password');
const { generateShortId } = require('../lib/short-id');
const { authenticateToken, optionalAuth } = require('../lib/jwt');
const { validateBody, createWishlistSchema, updateWishlistSchema, createItemSchema, updateItemSchema, claimItemSchema } = require('../lib/validation');

/**
 * GET /api/wishlists
 * Get user's wishlists (requires authentication)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const wishlists = await prisma.wishlist.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            items: true
          }
        }
      },
      orderBy: [
        { status: 'asc' }, // active first
        { createdAt: 'desc' }
      ]
    });

    res.json({ wishlists });

  } catch (error) {
    console.error('Wishlists fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/wishlists
 * Create a new wishlist (requires authentication)
 */
router.post('/', authenticateToken, validateBody(createWishlistSchema), async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, description, occasion, expiresAt, accessLevel, password, items } = req.validatedBody;

    // Validate password requirement
    if ((accessLevel === 'protected' || accessLevel === 'private') && !password) {
      return res.status(400).json({
        error: 'Password is required for protected and private lists'
      });
    }

    // Generate unique short ID
    let shortId = generateShortId();
    let existingWishlist = await prisma.wishlist.findFirst({
      where: { shareUrl: shortId }
    });

    let attempts = 0;
    while (existingWishlist && attempts < 10) {
      shortId = generateShortId();
      existingWishlist = await prisma.wishlist.findFirst({
        where: { shareUrl: shortId }
      });
      attempts++;
    }

    if (existingWishlist) {
      shortId = Date.now().toString(36).substring(-6);
    }

    // Hash password if needed
    let hashedPassword = null;
    if (password) {
      hashedPassword = await hashPassword(password);
    }

    // Create wishlist with items in a transaction
    const wishlist = await prisma.$transaction(async (tx) => {
      const newWishlist = await tx.wishlist.create({
        data: {
          name,
          description,
          occasion,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          accessLevel,
          password: hashedPassword,
          shareUrl: shortId,
          userId,
          status: 'active'
        },
        include: {
          items: true
        }
      });

      // Create wishlist items
      const wishlistItems = await Promise.all(
        items.map((item) =>
          tx.wishlistItem.create({
            data: {
              title: item.title,
              description: item.description || null,
              priority: item.priority || null,
              type: item.type || null,
              link: item.link || null,
              wishlistId: newWishlist.id
            }
          })
        )
      );

      return {
        ...newWishlist,
        items: wishlistItems
      };
    });

    res.status(201).json(wishlist);

  } catch (error) {
    console.error('Wishlist creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/wishlists/:id
 * Get a specific wishlist (public access for sharing)
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user?.userId;

    // Try to find by ID first, then by shareUrl
    const wishlist = await prisma.wishlist.findFirst({
      where: {
        OR: [
          { id },
          { shareUrl: id }
        ]
      },
      include: {
        items: {
          include: {
            claims: true
          },
          orderBy: { createdAt: 'asc' }
        },
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found' });
    }

    // Check if user is the owner
    const isOwner = currentUserId === wishlist.userId;

    // Check access permissions
    if (wishlist.accessLevel === 'private' && !isOwner) {
      return res.status(403).json({ error: 'This wishlist is private' });
    }

    // For protected lists, we should validate password in a separate endpoint
    // This endpoint returns the wishlist info without items for password validation

    res.json(wishlist);

  } catch (error) {
    console.error('Wishlist fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/wishlists/:id
 * Update a wishlist (owner only)
 */
router.put('/:id', authenticateToken, validateBody(updateWishlistSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const updateData = req.validatedBody;

    // Verify ownership
    const wishlist = await prisma.wishlist.findFirst({
      where: { id, userId }
    });

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found or access denied' });
    }

    // Clear password when switching to public
    if (updateData.accessLevel === 'public') {
      updateData.password = null;
    } else if (!updateData.password) {
      delete updateData.password;
    } else {
      updateData.password = await hashPassword(updateData.password);
    }

    // Parse date if provided
    if (updateData.expiresAt) {
      updateData.expiresAt = new Date(updateData.expiresAt);
    }

    const updatedWishlist = await prisma.wishlist.update({
      where: { id },
      data: updateData,
      include: {
        items: true,
        _count: {
          select: { items: true }
        }
      }
    });

    res.json(updatedWishlist);

  } catch (error) {
    console.error('Wishlist update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/wishlists/:id/items
 */
router.post('/:id/items', authenticateToken, validateBody(createItemSchema), async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { title, description, priority, type, link } = req.validatedBody;

    const wishlist = await prisma.wishlist.findFirst({ where: { id, userId } });
    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found or access denied' });
    }

    const item = await prisma.wishlistItem.create({
      data: {
        title,
        description: description || null,
        priority: priority || null,
        type: type || null,
        link: link || null,
        wishlistId: id,
      },
    });

    res.status(201).json(item);
  } catch (error) {
    console.error('Item create error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/wishlists/:id/items/:itemId
 */
router.put('/:id/items/:itemId', authenticateToken, validateBody(updateItemSchema), async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const userId = req.user.userId;
    const data = req.validatedBody;

    const item = await prisma.wishlistItem.findFirst({
      where: { id: itemId, wishlistId: id, wishlist: { userId } },
    });

    if (!item) {
      return res.status(404).json({ error: 'Item not found or access denied' });
    }

    const updated = await prisma.wishlistItem.update({
      where: { id: itemId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && { description: data.description || null }),
        ...(data.priority !== undefined && { priority: data.priority || null }),
        ...(data.type !== undefined && { type: data.type || null }),
        ...(data.link !== undefined && { link: data.link || null }),
      },
    });

    res.json(updated);
  } catch (error) {
    console.error('Item update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/wishlists/:id/items/:itemId
 */
router.delete('/:id/items/:itemId', authenticateToken, async (req, res) => {
  try {
    const { id, itemId } = req.params;
    const userId = req.user.userId;

    const item = await prisma.wishlistItem.findFirst({
      where: { id: itemId, wishlistId: id, wishlist: { userId } },
    });

    if (!item) {
      return res.status(404).json({ error: 'Item not found or access denied' });
    }

    if (item.isClaimed) {
      return res.status(409).json({ error: 'Cannot delete a claimed item' });
    }

    await prisma.wishlistItem.delete({ where: { id: itemId } });
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    console.error('Item delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/wishlists/:id
 * Delete a wishlist (owner only)
 */
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    // Verify ownership
    const wishlist = await prisma.wishlist.findFirst({
      where: { id, userId }
    });

    if (!wishlist) {
      return res.status(404).json({ error: 'Wishlist not found or access denied' });
    }

    await prisma.wishlist.delete({
      where: { id }
    });

    res.json({ message: 'Wishlist deleted successfully' });

  } catch (error) {
    console.error('Wishlist delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/wishlists/:id/claim
 * Claim an item in a wishlist (requires authentication)
 */
router.post('/:id/claim', authenticateToken, validateBody(claimItemSchema), async (req, res) => {
  try {
    const { id: wishlistId } = req.params;
    const { itemId } = req.validatedBody;
    const finalClaimerEmail = req.user.email;
    const finalClaimerName = req.user.name || req.user.email;

    // Verify the item exists and belongs to this wishlist
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlistId: wishlistId
      },
      include: {
        wishlist: true
      }
    });

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    if (item.isClaimed) {
      return res.status(409).json({ error: 'Item is already claimed' });
    }

    // Check if this email has already claimed this item
    const existingClaim = await prisma.itemClaim.findFirst({
      where: {
        itemId,
        claimerEmail: finalClaimerEmail
      }
    });

    if (existingClaim) {
      return res.status(409).json({ error: 'You have already claimed this item' });
    }

    // Create the claim and update the item
    await prisma.$transaction(async (tx) => {
      await tx.itemClaim.create({
        data: {
          itemId,
          claimerEmail: finalClaimerEmail,
          claimerName: finalClaimerName
        }
      });

      await tx.wishlistItem.update({
        where: { id: itemId },
        data: {
          isClaimed: true,
          claimedAt: new Date()
        }
      });
    });

    res.json({ message: 'Item claimed successfully' });

  } catch (error) {
    console.error('Item claim error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/wishlists/:id/claim
 * Remove a claim from an item
 */
router.delete('/:id/claim', validateBody(claimItemSchema), async (req, res) => {
  try {
    const { id: wishlistId } = req.params;
    const { itemId } = req.validatedBody;

    // Find the claim - either by authenticated user or by email
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required to remove claims' });
    }

    const claim = await prisma.itemClaim.findFirst({
        where: {
          itemId,
          claimerEmail: req.user.email
        }
    });

    if (!claim) {
      return res.status(404).json({ error: 'Claim not found' });
    }

    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlistId
      }
    });

    if (!item) {
      return res.status(404).json({ error: 'Item not found in this wishlist' });
    }

    // Remove the claim and update the item
    await prisma.$transaction(async (tx) => {
      await tx.itemClaim.delete({
        where: { id: claim.id }
      });

      await tx.wishlistItem.update({
        where: { id: itemId },
        data: {
          isClaimed: false,
          claimedAt: null
        }
      });
    });

    res.json({ message: 'Claim removed successfully' });

  } catch (error) {
    console.error('Claim removal error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
