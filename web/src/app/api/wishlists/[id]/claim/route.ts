import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: wishlistId } = await params
    const { itemId } = await request.json()

    if (!itemId) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 })
    }

    // Check if wishlist exists and get the item
    const wishlist = await prisma.wishlist.findUnique({
      where: { id: wishlistId },
      include: {
        items: {
          where: { id: itemId }
        }
      }
    })

    if (!wishlist) {
      return NextResponse.json({ error: 'Wishlist not found' }, { status: 404 })
    }

    if (wishlist.items.length === 0) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    const item = wishlist.items[0]

    // Check if item is already claimed
    if (item.isClaimed) {
      return NextResponse.json({ error: 'Item is already reserved' }, { status: 400 })
    }

    // Check if user is the owner (owners can't claim their own items)
    if (wishlist.userId === session.user.id) {
      return NextResponse.json({ error: 'You cannot reserve items from your own wishlist' }, { status: 400 })
    }

    // Create the claim record and update the item
    await prisma.$transaction([
      // Update the item as claimed
      prisma.wishlistItem.update({
        where: { id: itemId },
        data: {
          isClaimed: true,
          claimedAt: new Date()
        }
      }),
      // Create a claim record for tracking
      prisma.itemClaim.create({
        data: {
          itemId: itemId,
          claimerEmail: session.user.email,
          claimerName: session.user.name || session.user.email
        }
      })
    ])

    return NextResponse.json({ success: true, message: 'Item reserved successfully' })

  } catch (error) {
    console.error('Error claiming item:', error)
    return NextResponse.json({ error: 'Failed to reserve item' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: wishlistId } = await params
    const { itemId } = await request.json()

    if (!itemId) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 })
    }

    // Check if the item exists and is claimed by this user
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlist: { id: wishlistId }
      },
      include: {
        claims: {
          where: { claimerEmail: session.user.email }
        }
      }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    if (!item.isClaimed || item.claims.length === 0) {
      return NextResponse.json({ error: 'Item is not reserved by you' }, { status: 400 })
    }

    // Remove the claim and update the item
    await prisma.$transaction([
      // Remove the claim record
      prisma.itemClaim.deleteMany({
        where: {
          itemId: itemId,
          claimerEmail: session.user.email
        }
      }),
      // Update the item as unclaimed
      prisma.wishlistItem.update({
        where: { id: itemId },
        data: {
          isClaimed: false,
          claimedAt: null
        }
      })
    ])

    return NextResponse.json({ success: true, message: 'Reservation removed successfully' })

  } catch (error) {
    console.error('Error unclaiming item:', error)
    return NextResponse.json({ error: 'Failed to remove reservation' }, { status: 500 })
  }
}
