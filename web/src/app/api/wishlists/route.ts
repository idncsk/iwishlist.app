import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/password'
import { generateShortId } from '@/lib/short-id'
import { z } from 'zod'

// Validation schema for creating wishlists
const createWishlistSchema = z.object({
  name: z.string().min(1, 'Name is required').max(256, 'Name must be 256 characters or less'),
  description: z.string().max(256, 'Description must be 256 characters or less').optional().nullable(),
  expirationDate: z.string().optional().nullable(),
  accessLevel: z.enum(['public', 'protected', 'private']),
  password: z.string().optional().nullable(),
  items: z.array(z.object({
    title: z.string().min(1, 'Item title is required').max(128, 'Item title must be 128 characters or less'),
    description: z.string().max(2048, 'Item description must be 2048 characters or less').optional(),
    priority: z.enum(['MUST_HAVE', 'NICE_TO_HAVE', 'IF_YOU_INSIST']).nullable().optional(),
    link: z.string().url('Invalid URL').optional().nullable().or(z.literal(''))
  })).min(1, 'At least one item is required')
})

export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.email) {
      return NextResponse.json(
        { message: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get user's wishlists
    const wishlists = await prisma.wishlist.findMany({
      where: {
        user: {
          email: session.user.email
        }
      },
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
    })

    return NextResponse.json({ wishlists })

  } catch (error) {
    console.error('Wishlists fetch error:', error)
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Validate request data
    const validationResult = createWishlistSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    const { name, description, expirationDate, accessLevel, password, items } = validationResult.data

    // Validate password requirement
    if ((accessLevel === 'protected' || accessLevel === 'private') && !password) {
      return NextResponse.json(
        { error: 'Password is required for protected and private lists' },
        { status: 400 }
      )
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Generate a short ID for the wishlist (6 characters)
    let shortId = generateShortId()
    
    // Ensure uniqueness by checking against existing IDs
    let existingWishlist = await prisma.wishlist.findFirst({
      where: { shareUrl: shortId }
    })
    
    // If collision occurs, generate new ID (very rare)
    let attempts = 0
    while (existingWishlist && attempts < 10) {
      shortId = generateShortId()
      existingWishlist = await prisma.wishlist.findFirst({
        where: { shareUrl: shortId }
      })
      attempts++
    }
    
    if (existingWishlist) {
      // Fallback to timestamp-based ID if still colliding
      shortId = Date.now().toString(36).substring(-6)
    }

    // Hash password if needed
    let hashedPassword = null
    if (password) {
      hashedPassword = await hashPassword(password)
    }

    // Create wishlist with items in a transaction
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const wishlist = await prisma.$transaction(async (tx: any) => {
      const newWishlist = await tx.wishlist.create({
        data: {
          name,
          description,
          expiresAt: expirationDate ? new Date(expirationDate) : null,
          accessLevel,
          password: hashedPassword,
          shareUrl: shortId,
          userId: user.id,
          status: 'active'
        },
        include: {
          items: true
        }
      })

      // Create wishlist items
      const wishlistItems = await Promise.all(
        items.map((item) =>
          tx.wishlistItem.create({
            data: {
              title: item.title,
              description: item.description || null,
              priority: item.priority || null,
              link: item.link || null,
              wishlistId: newWishlist.id
            }
          })
        )
      )

      return {
        ...newWishlist,
        items: wishlistItems
      }
    })

    return NextResponse.json(wishlist, { status: 201 })

  } catch (error) {
    console.error('Wishlist creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
