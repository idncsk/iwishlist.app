import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const shareSchema = z.object({
  emails: z.array(z.string().email('Invalid email address')).min(1, 'At least one email is required').max(10, 'Maximum 10 emails allowed'),
  message: z.string().max(500, 'Message must be 500 characters or less').optional(),
  locale: z.string().optional().default('en')
})

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validationResult = shareSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    const { emails, message, locale } = validationResult.data
    const { id: wishlistId } = await params

    // Get the wishlist
    const wishlist = await prisma.wishlist.findUnique({
      where: { id: wishlistId },
      include: {
        user: true,
        items: {
          where: { isClaimed: false }
        }
      }
    })

    if (!wishlist) {
      return NextResponse.json(
        { error: 'Wishlist not found' },
        { status: 404 }
      )
    }

    // Check if user owns the wishlist
    if (wishlist.user.email !== session.user.email) {
      return NextResponse.json(
        { error: 'Unauthorized to share this wishlist' },
        { status: 403 }
      )
    }

    // Create the share URL
    const shareUrl = `${request.nextUrl.origin}/${locale}/l/${wishlist.shareUrl}`
    
    // Create email content
    const senderName = session.user.name || session.user.email
    const subject = `${senderName} shared a wishlist with you: ${wishlist.name}`
    
    const emailContent = `
Hi there!

${senderName} has shared their wishlist "${wishlist.name}" with you.

${message ? `Personal message: "${message}"` : ''}

The wishlist has ${wishlist.items.length} available items. You can view it and reserve items here:
${shareUrl}

${wishlist.description ? `Description: ${wishlist.description}` : ''}

Happy gifting!

---
This is an automated email from the Wishlist app.
    `.trim()

    // TODO: Implement actual email sending (using service like Resend, SendGrid, etc.)
    // For now, we'll just return the email content that would be sent
    
    const emailData = {
      to: emails,
      subject,
      content: emailContent,
      shareUrl
    }

    // Log the sharing activity (optional)
    console.log(`Wishlist ${wishlist.id} shared with ${emails.length} recipients by ${session.user.email}`)

    return NextResponse.json({
      message: 'Wishlist shared successfully',
      recipients: emails.length,
      shareUrl,
      // In development, return the email content for testing
      ...(process.env.NODE_ENV === 'development' && { emailPreview: emailData })
    })

  } catch (error) {
    console.error('Share wishlist error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}