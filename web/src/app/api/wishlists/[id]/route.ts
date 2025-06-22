import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    const params = await context.params
    const wishlistId = params.id

    if (!wishlistId) {
      return NextResponse.json(
        { error: 'Wishlist ID is required' },
        { status: 400 }
      )
    }

    // Find the wishlist with user and items
    const wishlist = await prisma.wishlist.findUnique({
      where: { id: wishlistId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        items: {
          include: {
            claims: {
              select: {
                claimerEmail: true,
                claimerName: true
              }
            }
          },
          orderBy: { createdAt: 'asc' }
        }
      }
    })

    if (!wishlist) {
      return NextResponse.json(
        { error: 'Wishlist not found' },
        { status: 404 }
      )
    }

    // Check if user has permission to view this wishlist
    const isOwner = session?.user?.email === wishlist.user.email

    // For private wishlists, only the owner can view without authentication
    if (wishlist.accessLevel === 'private' && !isOwner) {
      return NextResponse.json(
        { error: 'You do not have permission to view this wishlist' },
        { status: 403 }
      )
    }

    // For public and protected lists, anyone can view the wishlist details
    // (For protected lists, password check happens during claiming, not viewing)

    return NextResponse.json(wishlist)

  } catch (error) {
    console.error('Wishlist fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
